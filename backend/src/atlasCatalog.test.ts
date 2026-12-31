import { once } from "node:events";
import { createServer } from "node:http";
import { Worker } from "node:worker_threads";
import axios from "axios";
import request from "supertest";
import { ArchiveStore } from "@/archiveStore";
import { AtlasCatalog, type AtlasLibrary } from "@/atlasCatalog";
import { loadAtlasLibrary } from "@/atlasDelta";
import { runKTVServer } from "@/ktvServer";
import { createTestStorage } from "@/testStorage";
import * as bilibili from "@/utils";

const song = {
  id: "s1",
  title: "春日影",
  artists: ["燈"],
  aliases: ["Haru Hikage"],
  categoryIds: [],
  keywords: [],
};
const video: AtlasLibrary["videos"][number] = {
  id: "v3",
  songId: song.id,
  bvid: "BV1xx411c7mD",
  page: 3,
  title: "演唱会合集",
  partTitle: "原唱",
  vocal: "on",
  status: "reviewed",
  available: true,
  uploaderMid: 1,
  sourceTags: [],
  keywords: [],
};
const library: AtlasLibrary = {
  version: "1",
  epoch: "test",
  uploadersUpdatedAt: null,
  artists: [{ name: "燈", aliases: ["羊宮妃那"] }],
  categories: [],
  uploaders: [{ mid: 1, name: "小夜" }],
  songs: [song],
  videos: [
    {
      ...video,
      id: "v4",
      page: 4,
      partTitle: "伴奏",
      vocal: "off",
      status: "unreviewed",
    },
    video,
    { ...video, id: "v1", page: 1, available: false },
    { ...video, id: "v2", page: 2, songId: null },
  ],
};

const unchanged = {
  mode: "delta",
  epoch: library.epoch,
  version: library.version,
  uploadersUpdatedAt: library.uploadersUpdatedAt,
  upsertedSongs: [],
  removedSongIds: [],
  upsertedVideos: [],
  removedVideoIds: [],
  categories: null,
  artists: null,
  uploaders: [],
};

test("曲名优先于演唱者别名，演唱者别名优先于视频标题", () => {
  const catalog = new AtlasCatalog({
    ...library,
    songs: [
      { ...song, id: "s2", title: "夏夜", artists: ["小夜"] },
      song,
      { ...song, id: "s3", title: "羊宮妃那", artists: ["小夜"] },
    ],
    videos: [
      {
        ...video,
        id: "v5",
        songId: "s2",
        bvid: "BV1xx411c7mE",
        title: "羊宮妃那翻唱",
      },
      video,
      { ...video, id: "v6", songId: "s3", bvid: "BV1xx411c7mF" },
    ],
  });
  expect(
    catalog.search("羊宮妃那", 10).map((item) => item.song?.title),
  ).toEqual(["羊宮妃那", "春日影", "夏夜"]);
});

test("歌曲信息未匹配的搜索词必须在同一个分 P 中命中", () => {
  const catalog = new AtlasCatalog(library);
  expect(catalog.search("Ｈａｒｕ 伴奏", 10)[0].parts).toEqual([
    { page: 4, part: "伴奏", vocal: "off" },
  ]);
  expect(catalog.search("春日影 原唱 伴奏", 10)).toEqual([]);
});

describe("曲库增量同步", () => {
  const baseUrl = "https://atlas.example.org";
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("恢复的歌能搜到，撤下的分 P 搜不到，已有歌曲和视频按 ID 更新", async () => {
    const removed = { ...song, id: "removed", title: "冬晴" };
    const restored = { ...song, id: "restored", title: "夏夜" };
    const updated = { ...song, artists: ["新乐队"] };
    const newVideo = {
      ...video,
      id: "new",
      songId: restored.id,
      bvid: "BV1xx411c7mF",
    };
    const old = {
      ...library,
      songs: [song, removed],
      videos: [
        ...library.videos.slice(0, 2),
        { ...video, id: "v5", songId: removed.id, bvid: "BV1xx411c7mE" },
      ],
    };
    jest.spyOn(axios, "get").mockResolvedValue({
      status: 200,
      data: {
        ...unchanged,
        version: "2",
        upsertedSongs: [restored, updated],
        removedSongIds: [removed.id],
        upsertedVideos: [{ ...video, page: 5 }, newVideo],
        removedVideoIds: ["v4"],
        artists: [{ name: "新乐队", aliases: ["乐团"] }],
        uploaders: [{ mid: 1, name: "新名字" }],
      },
    });
    const next = await loadAtlasLibrary(baseUrl, old);
    const catalog = new AtlasCatalog(next);
    expect(catalog.search(removed.title, 10)).toEqual([]);
    expect(catalog.search("夏夜", 10)).toMatchObject([{ bvid: newVideo.bvid }]);
    expect(catalog.search("春日影 伴奏", 10)).toEqual([]);
    expect(catalog.search("乐团 新名字", 10)).toMatchObject([
      { bvid: video.bvid, parts: [{ page: 5 }] },
    ]);
  });

  test("仅 UP 主改名时也能用新名字搜到视频", async () => {
    const data = {
      ...unchanged,
      uploadersUpdatedAt: "2026-12-10T01:02:03.123456Z",
      uploaders: [{ mid: 1, name: "新名字" }],
    };
    jest.spyOn(axios, "get").mockResolvedValue({ status: 200, data });
    const next = await loadAtlasLibrary(baseUrl, library);
    expect(new AtlasCatalog(next).search("新名字", 10)).toMatchObject([
      { bvid: video.bvid },
    ]);
  });

  test.each([
    { reason: "服务端要求重置", status: 200, data: { mode: "reset" } },
    { reason: "增量接口返回 404", status: 404, data: null },
    {
      reason: "增量与本地曲库的 epoch 不一致",
      status: 200,
      data: { ...unchanged, epoch: "changed" },
    },
  ])("$reason，重新读取整库", async ({ status, data }) => {
    const fresh = { ...library, epoch: "changed" };
    jest
      .spyOn(axios, "get")
      .mockResolvedValueOnce({ status, data })
      .mockResolvedValueOnce({ status: 200, data: fresh });
    expect(await loadAtlasLibrary(baseUrl, library)).toEqual(fresh);
  });
});

describe("曲库和 B 站合并搜索", () => {
  const originalUrl = process.env.ATLAS_BASE_URL;
  const originalInterval = process.env.ATLAS_SYNC_INTERVAL;
  const other = {
    bvid: "BV1xx411c7mE",
    title: "春日影",
    tags: [],
    pic: "",
    parts: [],
  };

  async function search(afterStart?: Promise<unknown>) {
    const { storage } = createTestStorage();
    storage.getMany = jest.fn().mockResolvedValue({});
    const archive = new ArchiveStore(":memory:");
    const runtime = runKTVServer(storage, archive);
    try {
      await afterStart;
      const { body } = await request(runtime.app.callback())
        .get("/api/bilibiliSearch")
        .query({ keyword: "春日影" })
        .expect(200);
      return body.items;
    } finally {
      await runtime.close();
      archive.close();
    }
  }

  // 工作线程独立请求曲库。等到下一次请求出现，首次同步（成功或失败）就已结束。
  async function searchAfterFirstSync(status: number) {
    const server = createServer((req, res) => {
      const data = req.url === "/api/library" ? library : unchanged;
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    try {
      const addr = server.address();
      if (!addr || typeof addr === "string")
        throw new Error("本地曲库启动失败");
      process.env.ATLAS_BASE_URL = `http://127.0.0.1:${addr.port}`;
      process.env.ATLAS_SYNC_INTERVAL = "20ms";
      const next = once(server, "request").then(() => once(server, "request"));
      return await search(next);
    } finally {
      server.closeAllConnections();
      server.close();
    }
  }

  beforeEach(() => {
    jest.spyOn(bilibili, "searchBilibiliKtvVideos").mockResolvedValue({
      items: [other, { ...other, bvid: video.bvid }],
      directBvids: new Set(),
    });
    jest.spyOn(bilibili, "fetchBilibiliVideoParts").mockResolvedValue();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    if (originalUrl === undefined) delete process.env.ATLAS_BASE_URL;
    else process.env.ATLAS_BASE_URL = originalUrl;
    if (originalInterval === undefined) delete process.env.ATLAS_SYNC_INTERVAL;
    else process.env.ATLAS_SYNC_INTERVAL = originalInterval;
  });

  test("同一 BV 只展示一次，保留曲库中的可用分 P 和人声标记", async () => {
    jest.spyOn(axios, "get").mockResolvedValue({ data: { code: 0, data: {} } });
    expect(await searchAfterFirstSync(200)).toMatchObject([
      {
        bvid: video.bvid,
        song: { title: "春日影" },
        parts: [
          { page: 3, vocal: "on" },
          { page: 4, vocal: "off" },
        ],
      },
      { bvid: other.bvid },
    ]);
  });

  test("未配置曲库时直接搜索 B 站", async () => {
    delete process.env.ATLAS_BASE_URL;
    expect(await search()).toHaveLength(2);
  });

  test("首次同步失败时仍能搜到 B 站视频", async () => {
    expect(await searchAfterFirstSync(503)).toEqual(
      expect.arrayContaining([expect.objectContaining(other)]),
    );
  });

  test("等待曲库结果时工作线程退出，本次搜索仍返回 B 站视频", async () => {
    process.env.ATLAS_BASE_URL = "http://127.0.0.1:1";
    const post = jest
      .spyOn(Worker.prototype, "postMessage")
      .mockImplementationOnce(function (this: Worker) {
        void this.terminate();
      });
    expect(await search()).toEqual(
      expect.arrayContaining([expect.objectContaining(other)]),
    );
    expect(post).toHaveBeenCalled();
  });
});
