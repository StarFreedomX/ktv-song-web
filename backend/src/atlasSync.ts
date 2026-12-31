import axios from "axios";
import { AtlasCatalog, type AtlasLibrary } from "@/atlasCatalog";
import ktvLogger from "@/logger";

export function startAtlasSync(baseUrl: string, intervalMs: number) {
  let catalog: AtlasCatalog | undefined;
  let etag: string | undefined;
  let timer: NodeJS.Timeout | undefined;
  const controller = new AbortController();

  async function sync() {
    try {
      const response = await axios.get<AtlasLibrary>("/api/library", {
        baseURL: baseUrl,
        headers: {
          "Accept-Encoding": "gzip, br, deflate",
          ...(etag && { "If-None-Match": etag }),
        },
        signal: controller.signal,
        timeout: 60_000,
        validateStatus: (status) => status === 200 || status === 304,
      });
      if (response.status === 304 || controller.signal.aborted) return;
      // 索引构建成功后再替换曲库和 ETag，失败时下一轮仍从上一版同步。
      catalog = new AtlasCatalog(response.data);
      etag = response.headers.etag;
      ktvLogger.info("[Atlas] 曲库已更新", response.data.version);
    } catch (error) {
      if (!controller.signal.aborted) {
        ktvLogger.warn(
          "[Atlas] 同步失败",
          error instanceof Error ? error.message : error,
        );
      }
    } finally {
      // Node 会把超出 32 位有符号整数范围的延时降为 1 毫秒。
      if (!controller.signal.aborted) {
        timer = setTimeout(sync, Math.min(intervalMs, 2_147_483_647));
      }
    }
  }

  void sync();
  return {
    search: (keyword: string, limit: number) =>
      catalog?.search(keyword, limit) ?? [],
    close() {
      clearTimeout(timer);
      controller.abort();
    },
  };
}
