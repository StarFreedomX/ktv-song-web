import { LRUCache } from "lru-cache";
import type { ArchiveStore } from "@/archiveStore";
import ktvLogger from "@/logger";
import type { Storage } from "@/storage";
import { BILIBILI_COVER_NAMESPACE } from "@/types";
import { fetchBilibiliCovers } from "@/utils";
import {
  buildYearReport,
  getYearRange,
  normalizeName,
  type ReportSong,
  type YearReport,
} from "./report";

const REPORT_TTL_MS = 60 * 60 * 1000;
const COVER_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/** 年度总结：只读房间存档，按年份统计后缓存在进程内。 */
export class YearReports {
  private readonly reports = new LRUCache<number, YearReport>({
    max: 3,
    ttl: REPORT_TTL_MS,
  });
  private readonly excludedRooms: Set<string>;

  constructor(
    private readonly storage: Storage,
    private readonly archiveStore: ArchiveStore,
    excludedRooms = "",
  ) {
    this.excludedRooms = new Set(
      excludedRooms
        .toLowerCase()
        .split(/[\s,]+/)
        .filter(Boolean),
    );
  }

  private getReport(year: number) {
    let report = this.reports.get(year);
    if (!report) {
      const { from, to } = getYearRange(year);
      const rows = this.archiveStore
        .listActiveBetween(from, to)
        .filter(({ uuid }) => !this.excludedRooms.has(uuid.toLowerCase()));
      report = buildYearReport(rows, year);
      this.reports.set(year, report);
    }
    return report;
  }

  /** 首页封面墙，开放前也能看。 */
  async getWall(year: number) {
    const { wall } = this.getReport(year);
    const covers = await this.getCovers(wall);
    return wall.flatMap((bvid) => covers[bvid] || []);
  }

  async getSite(year: number) {
    const { top, ...site } = this.getReport(year).site;
    const covers = await this.getCovers(top.map(({ bvid }) => bvid));
    return { ...site, top: top.map((song) => withCover(song, covers)) };
  }

  async getPerson(year: number, name: string) {
    const person = this.getReport(year).people.get(normalizeName(name));
    if (!person) return null;
    const { first, partner, top, onlyMine } = person;
    const covers = await this.getCovers(
      [
        ...(first.song ? [first.song] : []),
        ...(partner?.shared ?? []),
        ...top,
        ...onlyMine.songs,
      ].map(({ bvid }) => bvid),
    );
    const attach = <T extends ReportSong>(song: T) => withCover(song, covers);
    return {
      ...person,
      first: { ...first, song: first.song && attach(first.song) },
      partner: partner && { ...partner, shared: partner.shared.map(attach) },
      top: top.map(attach),
      onlyMine: { ...onlyMine, songs: onlyMine.songs.map(attach) },
    };
  }

  /** 查不到的封面留空，不影响报告本身。 */
  private async getCovers(bvids: string[]) {
    const ids = [...new Set(bvids.filter(Boolean))];
    const covers = await this.storage.getMany<string>(
      BILIBILI_COVER_NAMESPACE,
      ids,
    );
    const missing = ids.filter((bvid) => covers[bvid] === undefined);
    if (!missing.length) return covers;
    let fetched: Record<string, string>;
    try {
      fetched = await fetchBilibiliCovers(missing);
    } catch (error) {
      ktvLogger.warn(
        "[YearReport] 封面查询失败",
        error instanceof Error ? error.message : error,
      );
      return covers;
    }
    await Promise.all(
      Object.entries(fetched).map(([bvid, cover]) =>
        this.storage.set(BILIBILI_COVER_NAMESPACE, bvid, cover, COVER_TTL_MS),
      ),
    );
    return { ...covers, ...fetched };
  }
}

function withCover<T extends ReportSong>(
  { bvid, ...song }: T,
  covers: Record<string, string | undefined>,
) {
  return { ...song, cover: covers[bvid] || "" };
}
