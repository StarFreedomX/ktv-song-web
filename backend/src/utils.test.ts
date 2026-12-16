import axios from "axios";
import { isBilibiliUrl, resolveAcfunUrl } from "@/utils";

jest.mock("axios");

describe("resolveAcfunUrl", () => {
  // 从 ac35558093 的页面截取前 10 个分 P 的 ID，标题用于验证转义和对象边界。
  const videoList = [
    "28353673",
    "28353677",
    "28353681",
    "28353684",
    "28353688",
    "28353692",
    "28353695",
    "28353697",
    "28353701",
    "28353704",
  ].map((id) => ({ id }));
  const info = JSON.stringify({ title: '引号 " 和括号 }', videoList });
  const page = `<script>window.pageInfo = window.videoInfo = ${info}; other({});</script>`;
  const get = jest.mocked(axios.get);
  beforeEach(() => {
    get.mockReset();
    get.mockResolvedValue({ data: page });
  });

  test("手机分享链接不带 vid 时直接转换，无需请求视频页", async () => {
    expect(
      await resolveAcfunUrl("https://m.acfun.cn/v/?ac=35558093&sid=abc"),
    ).toBe("https://www.acfun.cn/v/ac35558093");
    expect(get).not.toHaveBeenCalled();
  });

  test.each([
    ["28353673", "https://www.acfun.cn/v/ac35558093"],
    ["28353704", "https://www.acfun.cn/v/ac35558093_10"],
  ])("按 vid %s 在列表中的位置确定分 P", async (vid, expected) => {
    expect(await resolveAcfunUrl(`m.acfun.cn/v/?ac=35558093&vid=${vid}`)).toBe(
      expected,
    );
  });

  test("找不到指定的 vid 时提示错误，避免误播第 1 P", async () => {
    await expect(
      resolveAcfunUrl("m.acfun.cn/v/?ac=35558093&vid=99999999"),
    ).rejects.toThrow("找不到指定的分 P");
  });

  test("网页链接保留分 P，去掉查询参数和片段", async () => {
    expect(await resolveAcfunUrl("acfun.cn/v/ac123_2")).toBe(
      "https://www.acfun.cn/v/ac123_2",
    );
    expect(
      await resolveAcfunUrl("http://www.acfun.cn/v/ac123_2/?from=share#t=3"),
    ).toBe("https://www.acfun.cn/v/ac123_2");
    expect(get).not.toHaveBeenCalled();
  });

  test("不改写其他域名、非视频路径或无效编号", async () => {
    expect(
      await resolveAcfunUrl("https://m.acfun.cn.example/v/?ac=123"),
    ).toBeNull();
    expect(await resolveAcfunUrl("https://www.acfun.cn/a/ac123")).toBeNull();
    expect(await resolveAcfunUrl("https://m.acfun.cn/v/?ac=123_2")).toBeNull();
    expect(await resolveAcfunUrl("https://www.acfun.cn/v/ac123_0")).toBeNull();
  });
});

describe("isBilibiliUrl", () => {
  test("接受 B 站网页和短链域名", () => {
    expect(isBilibiliUrl("https://b23.tv/abc123")).toBe(true);
    expect(isBilibiliUrl("https://bili22.cn/abc123")).toBe(true);
    expect(isBilibiliUrl("https://bili23.cn/abc123")).toBe(true);
    expect(isBilibiliUrl("https://bili33.cn/abc123")).toBe(true);
    expect(isBilibiliUrl("https://bili2233.cn/abc123")).toBe(true);
    expect(isBilibiliUrl("https://www.bilibili.com/video/BV1xx411c7mD")).toBe(
      true,
    );
    expect(isBilibiliUrl("https://m.bilibili.com/video/BV1xx411c7mD")).toBe(
      true,
    );
  });

  test("拒绝伪装域名和非 HTTP 链接", () => {
    expect(isBilibiliUrl("https://evil.example/?url=b23.tv")).toBe(false);
    expect(isBilibiliUrl("https://b23.tv.evil.example/")).toBe(false);
    expect(isBilibiliUrl("https://bili2233.cn.evil.example/")).toBe(false);
    expect(isBilibiliUrl("https://b23.tv@127.0.0.1/")).toBe(false);
    expect(isBilibiliUrl("bilibili://video/BV1xx411c7mD")).toBe(false);
    expect(isBilibiliUrl(123)).toBe(false);
  });
});
