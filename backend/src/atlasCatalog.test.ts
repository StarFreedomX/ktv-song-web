import axios from "axios";
import request from "supertest";
import { ArchiveStore } from "@/archiveStore";
import { AtlasCatalog, type AtlasLibrary } from "@/atlasCatalog";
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
  artists: [{ name: "燈", aliases: ["羊宮妃那"] }],
  categories: [],
  uploaders: [{ mid: 1, name: "小夜" }],
  songs: [song],
  videos: [
    {
      ...video,
      page: 4,
      partTitle: "伴奏",
      vocal: "off",
      status: "unreviewed",
    },
    video,
    { ...video, page: 1, available: false },
    { ...video, page: 2, songId: null },
  ],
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
      { ...video, songId: "s2", bvid: "BV1xx411c7mE", title: "羊宮妃那翻唱" },
      video,
      { ...video, songId: "s3", bvid: "BV1xx411c7mF" },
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

describe("曲库和 B 站合并搜索", () => {
  const originalUrl = process.env.ATLAS_BASE_URL;
  const other = {
    bvid: "BV1xx411c7mE",
    title: "春日影",
    tags: [],
    pic: "",
    parts: [],
  };

  async function search() {
    const { storage } = createTestStorage();
    storage.getMany = jest.fn().mockResolvedValue({});
    const archive = new ArchiveStore(":memory:");
    const runtime = runKTVServer(storage, archive);
    try {
      const { body } = await request(runtime.app.callback())
        .get("/api/bilibiliSearch")
        .query({ keyword: "春日影" })
        .expect(200);
      return body.items;
    } finally {
      runtime.close();
      archive.close();
    }
  }

  beforeEach(() => {
    process.env.ATLAS_BASE_URL = "https://atlas.example.org";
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
  });

  test("同一 BV 只展示一次，保留曲库中的可用分 P 和人声标记", async () => {
    jest
      .spyOn(axios, "get")
      .mockResolvedValueOnce({ status: 200, headers: {}, data: library })
      .mockResolvedValue({ data: { code: 0, data: {} } });
    expect(await search()).toMatchObject([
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
    const get = jest
      .spyOn(axios, "get")
      .mockRejectedValue(new Error("unexpected"));
    expect(await search()).toHaveLength(2);
    expect(get).not.toHaveBeenCalled();
  });

  test("首次同步失败时仍能搜到 B 站视频", async () => {
    jest.spyOn(axios, "get").mockRejectedValue(new Error("offline"));
    expect(await search()).toEqual(
      expect.arrayContaining([expect.objectContaining(other)]),
    );
  });
});
