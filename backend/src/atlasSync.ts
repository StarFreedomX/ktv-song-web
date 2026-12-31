import { join } from "node:path";
import { Worker } from "node:worker_threads";
import ktvLogger from "@/logger";
import type { BilibiliSearchVideo } from "@/types";

export interface AtlasQuery {
  id: number;
  keyword: string;
  limit: number;
}
export type AtlasReply = { id: number; items: BilibiliSearchVideo[] };

export function startAtlasSync(baseUrl: string, intervalMs: number) {
  let worker: Worker | undefined;
  let restart: NodeJS.Timeout | undefined;
  let nextId = 0;
  const pending = new Map<number, (items: BilibiliSearchVideo[]) => void>();

  function releaseQueries() {
    worker = undefined;
    for (const resolve of pending.values()) resolve([]);
    pending.clear();
  }

  function retry(reason: unknown) {
    releaseQueries();
    ktvLogger.warn(
      "[Atlas] 工作线程中断，稍后重启",
      reason instanceof Error ? reason.message : reason,
    );
    restart = setTimeout(start, 5000);
  }

  function start() {
    // 开发时用 tsx 加载源码，构建后两个入口都在 lib 目录。
    const source = __filename.endsWith(".ts");
    let current: Worker;
    try {
      current = new Worker(
        join(__dirname, source ? "atlasWorker.ts" : "atlasWorker.js"),
        {
          workerData: { baseUrl, intervalMs },
          execArgv: source ? ["--require", "tsx/cjs"] : [],
        },
      );
    } catch (error) {
      retry(error);
      return;
    }
    worker = current;
    current.on("message", ({ id, items }: AtlasReply) => {
      pending.get(id)?.(items);
      pending.delete(id);
    });
    // 未捕获异常会依次触发 error 和 exit，同一个线程只处理一次。
    current.on("error", (error) => {
      if (worker === current) retry(error);
    });
    current.on("exit", (code) => {
      if (worker === current) retry(`退出码 ${code}`);
    });
  }

  start();
  return {
    search(keyword: string, limit: number): Promise<BilibiliSearchVideo[]> {
      const current = worker;
      if (!current) return Promise.resolve([]);
      return new Promise((resolve) => {
        const id = ++nextId;
        pending.set(id, resolve);
        current.postMessage({ id, keyword, limit } satisfies AtlasQuery);
      });
    },
    close() {
      clearTimeout(restart);
      const current = worker;
      releaseQueries();
      return current?.terminate();
    },
  };
}
