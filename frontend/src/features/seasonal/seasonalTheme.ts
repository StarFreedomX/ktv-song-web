import { shallowRef, type Component } from "vue";
import { syncThemeColor } from "@/theme";
import type { Song } from "@/types/song";

interface SeasonalDecorations {
  home?: Component<{ roomCode: string }>;
  nowPlaying?: Component<{
    song: Song | null;
    queue: Song[];
    sungCount: number;
  }>;
  avatar?: (name: string) => string;
}

interface SeasonalTheme {
  /** 写到根元素的 data-season，主题样式都以它为前缀。 */
  id: string;
  /** 按访客本地日期判断。 */
  inSeason: (now: Date) => boolean;
  /** 页面装饰及其样式、素材，用到时才下载。 */
  load: () => Promise<SeasonalDecorations>;
}

const themes: SeasonalTheme[] = [
  {
    id: "christmas",
    // 12 月 20 日至 27 日
    inSeason: (now) =>
      now.getMonth() === 11 && now.getDate() >= 20 && now.getDate() <= 27,
    load: () => import("./christmas"),
  },
  {
    id: "new-year",
    // 12 月 28 日至次年 1 月 7 日
    inSeason: (now) =>
      (now.getMonth() === 11 && now.getDate() >= 28) ||
      (now.getMonth() === 0 && now.getDate() <= 7),
    load: () => import("./new-year"),
  },
];

export function getSeasonalTheme(now = new Date()) {
  return themes.find((theme) => theme.inSeason(now));
}

/** 当前节日的页面装饰，没有主题时为空。 */
export const seasonalDecorations = shallowRef<SeasonalDecorations | null>(null);

let enabled = false;

export async function applySeasonalTheme(value: boolean) {
  enabled = value;
  const theme = value ? getSeasonalTheme() : undefined;
  // 装饰下载失败时保持普通界面
  const loaded = await theme?.load().catch(() => undefined);
  if (enabled !== value) return;

  seasonalDecorations.value = loaded ?? null;
  const root = document.documentElement;
  if (theme && loaded) root.dataset.season = theme.id;
  else delete root.dataset.season;
  syncThemeColor();
}
