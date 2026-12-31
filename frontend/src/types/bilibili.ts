export interface BilibiliVideoPart {
  page: number;
  part: string;
  vocal?: "on" | "off" | "unknown";
}

export type BilibiliPartsResponse =
  | { success: true; parts: BilibiliVideoPart[] }
  | { success: false; msg?: string };

export interface BilibiliSearchVideo {
  bvid: string;
  title: string;
  pic: string;
  picProxy?: string;
  author?: string;
  tags: string[];
  rawTags?: string[];
  song?: { id: string; title: string; artists: string[] };
  instrumentalWarning?: boolean;
  parts: BilibiliVideoPart[];
}

export interface BilibiliPartSelection {
  item: BilibiliSearchVideo;
  part: BilibiliVideoPart;
}

export type BilibiliSearchResponse =
  | { success: true; keyword: string; items: BilibiliSearchVideo[] }
  | { success: false; msg?: string };
