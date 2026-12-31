import { parentPort, workerData } from "node:worker_threads";
import { AtlasCatalog, type AtlasLibrary } from "@/atlasCatalog";
import { loadAtlasLibrary } from "@/atlasDelta";
import type { AtlasQuery, AtlasReply } from "@/atlasSync";
import ktvLogger from "@/logger";

const { baseUrl, intervalMs }: { baseUrl: string; intervalMs: number } =
  workerData;
let snapshot: { library: AtlasLibrary; catalog: AtlasCatalog } | undefined;

async function sync() {
  try {
    const library = await loadAtlasLibrary(baseUrl, snapshot?.library);
    if (library !== snapshot?.library) {
      // 快照、游标和索引一起替换，构建失败时仍使用上一版。
      snapshot = { library, catalog: new AtlasCatalog(library) };
      ktvLogger.info("[Atlas] 曲库已更新", library.version);
    }
  } catch (error) {
    ktvLogger.warn(
      "[Atlas] 同步失败",
      error instanceof Error ? error.message : error,
    );
  } finally {
    // 超出有符号 32 位整数范围时，Node 会把延时降为 1 毫秒。
    setTimeout(sync, Math.min(intervalMs, 2_147_483_647));
  }
}

parentPort!.on("message", ({ id, keyword, limit }: AtlasQuery) => {
  const items = snapshot?.catalog.search(keyword, limit) ?? [];
  parentPort!.postMessage({ id, items } satisfies AtlasReply);
});

void sync();
