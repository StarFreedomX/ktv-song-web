import type { Middleware } from "koa";
import ktvLogger from "@/logger";
import type { Storage } from "@/storage";
import { REQUEST_ID_NAMESPACE } from "@/types";

/** 处理中的占位值；处理完成后替换为首次响应。 */
const PENDING = 1;

interface RidResult {
  status: number;
  body: unknown;
}

const isRidResult = (value: unknown): value is RidResult =>
  typeof value === "object" && value !== null && "status" in value;

export function createRidMiddleware(storage: Storage, ridExpiredTime: number) {
  // POST 请求幂等：相同 rid 只执行一次，重试返回首次响应。
  // 首次处理抛错或返回 5xx 时释放 rid，允许用同一 rid 重试。
  const ridMiddleware: Middleware = async (koaCtx, next) => {
    if (koaCtx.method !== "POST") return next();
    const rid = koaCtx?.header?.["request-id"];
    // 未传rid，按照正常逻辑处理
    if (!rid) return next();
    // rid非法，直接拒绝
    if (typeof rid !== "string" || rid.length > 40) {
      koaCtx.status = 400;
      return (koaCtx.body = {
        success: false,
        message: "request-id is invalid",
      });
    }

    const acquire = await storage.setIfAbsent(
      REQUEST_ID_NAMESPACE,
      rid,
      PENDING,
      ridExpiredTime,
    );
    if (!acquire) {
      const saved = await storage.get<unknown>(REQUEST_ID_NAMESPACE, rid);
      if (!isRidResult(saved)) {
        koaCtx.body = { success: false, duplicated: true, pending: true };
        return;
      }
      koaCtx.status = saved.status;
      koaCtx.body =
        saved.body &&
        typeof saved.body === "object" &&
        !Array.isArray(saved.body)
          ? { ...saved.body, duplicated: true }
          : saved.body;
      return;
    }

    const release = async () => {
      try {
        await storage.remove(REQUEST_ID_NAMESPACE, rid);
      } catch (error) {
        ktvLogger.warn("释放 request-id 失败：", rid, error);
      }
    };
    try {
      await next();
    } catch (error) {
      await release();
      throw error;
    }
    if (koaCtx.status >= 500) return release();
    try {
      await storage.set<RidResult>(
        REQUEST_ID_NAMESPACE,
        rid,
        { status: koaCtx.status, body: koaCtx.body },
        ridExpiredTime,
      );
    } catch (error) {
      // 响应已生成，保存失败不影响本次请求；重试会在去重窗口内收到 pending。
      ktvLogger.warn("保存 request-id 响应失败：", rid, error);
    }
  };
  return ridMiddleware;
}
