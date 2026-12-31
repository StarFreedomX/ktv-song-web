import type { BilibiliSearchVideo, BilibiliVideoPart } from "@/types";
import { detectBilibiliTags, normalizeSearchText } from "@/utils";

type SongInfo = NonNullable<BilibiliSearchVideo["song"]>;

/** GET /api/library 公开快照中用于检索和点歌的字段。 */
export interface AtlasLibrary {
  version: string;
  epoch?: string;
  uploadersUpdatedAt?: string | null;
  artists?: { name: string; aliases: string[] }[];
  categories: { id: string; name: string; aliases: string[] }[];
  uploaders: { mid: number; name: string }[];
  songs: (SongInfo & {
    aliases: string[];
    keywords: string[];
    categoryIds: string[];
  })[];
  videos: {
    id: string;
    bvid: string;
    songId: string | null;
    available: boolean;
    status: "reviewed" | "unreviewed" | "rejected" | "pending";
    page: number;
    vocal: "on" | "off" | "unknown";
    title: string;
    partTitle: string;
    uploaderMid: number | null;
    sourceTags: string[];
    keywords: string[];
  }[];
}

interface IndexedPart {
  bvid: string;
  title: string;
  author: string;
  rawTags: string[];
  part: BilibiliVideoPart;
  fields: string[];
}

interface IndexedSong {
  song: SongInfo;
  title: string;
  fields: string[];
  parts: IndexedPart[];
}

// 对照演唱者表时沿用 atlas 的名字判重规则，保留名字里的标点。
const artistKey = (name: string) =>
  name.normalize("NFKC").replace(/\s+/gu, "").toLowerCase();

// 隔开同一层里的不同字段，避免一个搜索词跨两个别名命中。
const indexText = (values: string[]) => normalizeSearchText(values.join("\0"));

function indexLibrary(library: AtlasLibrary) {
  if (
    typeof library?.version !== "string" ||
    !Array.isArray(library.songs) ||
    !Array.isArray(library.videos)
  ) {
    throw new Error("Atlas 曲库格式错误");
  }
  const artistAliases = new Map(
    library.artists?.map((artist) => [artistKey(artist.name), artist.aliases]),
  );
  const categories = new Map(
    library.categories.map((c) => [c.id, [c.name, ...c.aliases]]),
  );
  const uploaders = new Map(library.uploaders.map((u) => [u.mid, u.name]));
  const songs = new Map<string, IndexedSong>();
  for (const {
    id,
    title,
    artists,
    aliases,
    keywords,
    categoryIds,
  } of library.songs) {
    songs.set(id, {
      song: { id, title, artists },
      title: normalizeSearchText(title),
      fields: [
        indexText([title, ...aliases]),
        indexText(
          artists.flatMap((name) => [
            name,
            ...(artistAliases.get(artistKey(name)) ?? []),
          ]),
        ),
        indexText([
          ...keywords,
          ...categoryIds.flatMap((id) => categories.get(id) ?? []),
        ]),
      ],
      parts: [],
    });
  }

  for (const video of library.videos) {
    if (
      !video.songId ||
      video.available !== true ||
      (video.status !== "reviewed" && video.status !== "unreviewed")
    )
      continue;
    const song = songs.get(video.songId);
    if (!song || !Number.isSafeInteger(video.page) || video.page < 1) continue;
    const { bvid, title, page, partTitle, vocal, uploaderMid, sourceTags } =
      video;
    const author =
      uploaderMid === null ? "" : (uploaders.get(uploaderMid) ?? "");
    song.parts.push({
      bvid,
      title,
      author,
      rawTags: sourceTags,
      part: { page, part: partTitle || title, vocal },
      fields: [
        indexText(video.keywords),
        indexText([title, partTitle]),
        indexText([author, ...sourceTags]),
      ],
    });
  }
  return [...songs.values()].filter((song) => song.parts.length);
}

// 与 atlas 同层曲名排序一致，依次比较全名、前缀、连续片段、分散命中。
function rankTitle(title: string, terms: string[], phrase: string) {
  let start = title.length;
  let end = 0;
  for (const term of terms) {
    const pos = title.indexOf(term);
    if (pos < 0) return [4, 0, 0, title.length];
    start = Math.min(start, pos);
    end = Math.max(end, pos + term.length);
  }
  const pos = title.indexOf(phrase);
  return [
    title === phrase ? 0 : pos === 0 ? 1 : pos >= 0 ? 2 : 3,
    pos >= 0 ? pos : end - start,
    start,
    title.length,
  ];
}

function matchSong(entry: IndexedSong, terms: string[], phrase: string) {
  const missing: string[] = [];
  let score = 0;
  for (const term of terms) {
    const tier = entry.fields.findIndex((field) => field.includes(term));
    if (tier < 0) missing.push(term);
    else score += tier;
  }

  let parts = entry.parts;
  if (missing.length) {
    // 歌曲没命中的词必须由同一分 P 补齐。只在完整命中的分 P 里取每个词的最佳层级。
    const best = missing.map(() => Infinity);
    parts = parts.filter((part) => {
      const tiers = missing.map((term) =>
        part.fields.findIndex((field) => field.includes(term)),
      );
      if (tiers.includes(-1)) return false;
      // 视频关键词与歌曲关键词同为第 2 层，其后是标题、UP 主和标签。
      tiers.forEach((tier, i) => {
        best[i] = Math.min(best[i], tier + 2);
      });
      return true;
    });
    if (!parts.length) return;
    for (const tier of best) score += tier;
  }

  return {
    song: entry.song,
    parts,
    rank: [score, ...rankTitle(entry.title, terms, phrase)],
  };
}

export class AtlasCatalog {
  private readonly songs: IndexedSong[];

  constructor(library: AtlasLibrary) {
    this.songs = indexLibrary(library);
  }

  search(keyword: string, limit: number): BilibiliSearchVideo[] {
    const terms = keyword
      .split(/\s+/u)
      .map(normalizeSearchText)
      .filter(Boolean);
    if (!terms.length) return [];
    const phrase = terms.join("");
    const matches = [];
    for (const entry of this.songs) {
      const match = matchSong(entry, terms, phrase);
      if (match) matches.push(match);
    }
    matches.sort((a, b) => {
      for (let i = 0; i < a.rank.length; i++) {
        const diff = a.rank[i] - b.rank[i];
        if (diff) return diff;
      }
      return 0;
    });

    const videos = new Map<string, BilibiliSearchVideo>();
    for (const { song, parts } of matches) {
      for (const { bvid, title, author, rawTags, part } of parts) {
        let item = videos.get(bvid);
        if (!item) {
          if (videos.size >= limit) continue;
          item = {
            bvid,
            title,
            author,
            rawTags,
            song,
            pic: "",
            tags: detectBilibiliTags(title),
            parts: [],
          };
          videos.set(bvid, item);
        }
        // 同一 BV 收录多首歌时，只展示最相关歌曲的分 P。
        if (
          item.song?.id === song.id &&
          !item.parts.some((p) => p.page === part.page)
        ) {
          item.parts.push(part);
        }
      }
      if (videos.size >= limit) break;
    }
    for (const video of videos.values())
      video.parts.sort((a, b) => a.page - b.page);
    return [...videos.values()];
  }
}
