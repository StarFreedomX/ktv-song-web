import type { Context, Middleware } from "koa";
import { createRidMiddleware } from "@/middleware";
import { createTestStorage } from "@/testStorage";
import { REQUEST_ID_NAMESPACE } from "@/types";

describe("rid middleware", () => {
  const rid = "123e4567-e89b-12d3-a456-426614174000";
  const ttl = 60 * 1000;
  let storage: ReturnType<typeof createTestStorage>;
  let middleware: Middleware;
  let handler: jest.Mock<Promise<void>, [Context]>;

  const createContext = (method: string, requestId?: string | string[]) =>
    ({
      method,
      status: 404,
      header: requestId === undefined ? {} : { "request-id": requestId },
    }) as Context;
  const run = (ctx: Context) => middleware(ctx, () => handler(ctx));

  beforeEach(() => {
    storage = createTestStorage();
    middleware = createRidMiddleware(storage.storage, ttl);
    handler = jest.fn(async (ctx: Context) => {
      ctx.status = 200;
      ctx.body = { success: true, hash: "h1" };
    });
  });

  test("非 POST 请求直接放行", async () => {
    await run(createContext("GET", rid));
    expect(handler).toHaveBeenCalledTimes(1);
    expect(storage.mocks.setIfAbsent).not.toHaveBeenCalled();
  });

  test("未传 rid 的 POST 请求直接放行", async () => {
    await run(createContext("POST"));
    expect(handler).toHaveBeenCalledTimes(1);
    expect(storage.mocks.setIfAbsent).not.toHaveBeenCalled();
  });

  test("首次 UUID 请求放行并设置过期时间", async () => {
    await run(createContext("POST", rid));
    expect(handler).toHaveBeenCalledTimes(1);
    expect(storage.mocks.setIfAbsent).toHaveBeenCalledWith(
      REQUEST_ID_NAMESPACE,
      rid,
      expect.anything(),
      ttl,
    );
  });

  test("相同 rid 重试不重复执行，并返回首次响应", async () => {
    await run(createContext("POST", rid));
    const ctx = createContext("POST", rid);
    await run(ctx);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(ctx.status).toBe(200);
    expect(ctx.body).toEqual({ success: true, hash: "h1", duplicated: true });
  });

  test("业务拒绝也按首次响应返回", async () => {
    handler.mockImplementationOnce(async (ctx) => {
      ctx.status = 200;
      ctx.body = { success: false, code: "REJECT" };
    });
    await run(createContext("POST", rid));
    const ctx = createContext("POST", rid);
    await run(ctx);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(ctx.body).toEqual({
      success: false,
      code: "REJECT",
      duplicated: true,
    });
  });

  test("首次请求处理中时，相同 rid 返回 pending 且不执行", async () => {
    let finish!: () => void;
    handler.mockImplementationOnce(
      (ctx) =>
        new Promise<void>((resolve) => {
          finish = () => {
            ctx.status = 200;
            ctx.body = { success: true };
            resolve();
          };
        }),
    );
    const first = run(createContext("POST", rid));
    const second = createContext("POST", rid);
    await run(second);
    finish();
    await first;
    expect(handler).toHaveBeenCalledTimes(1);
    expect(second.body).toEqual({
      success: false,
      duplicated: true,
      pending: true,
    });
  });

  test("首次请求抛错时释放 rid，可用同一 rid 重试", async () => {
    handler.mockRejectedValueOnce(new Error("boom"));
    await expect(run(createContext("POST", rid))).rejects.toThrow("boom");
    const ctx = createContext("POST", rid);
    await run(ctx);
    expect(handler).toHaveBeenCalledTimes(2);
    expect(ctx.body).toEqual({ success: true, hash: "h1" });
  });

  test("首次请求返回 5xx 时释放 rid，可用同一 rid 重试", async () => {
    handler.mockImplementationOnce(async (ctx) => {
      ctx.status = 503;
      ctx.body = { success: false };
    });
    await run(createContext("POST", rid));
    const ctx = createContext("POST", rid);
    await run(ctx);
    expect(handler).toHaveBeenCalledTimes(2);
    expect(ctx.body).toEqual({ success: true, hash: "h1" });
  });

  test("不同 rid 的请求分别执行", async () => {
    await run(createContext("POST", rid));
    await run(createContext("POST", "123e4567-e89b-12d3-a456-426614174001"));
    expect(handler).toHaveBeenCalledTimes(2);
  });

  test.each(["x".repeat(41), [rid]])("拒绝非法 rid：%j", async (requestId) => {
    const ctx = createContext("POST", requestId);
    await run(ctx);
    expect(ctx.status).toBe(400);
    expect(ctx.body).toEqual({
      success: false,
      message: "request-id is invalid",
    });
    expect(handler).not.toHaveBeenCalled();
    expect(storage.mocks.setIfAbsent).not.toHaveBeenCalled();
  });
});
