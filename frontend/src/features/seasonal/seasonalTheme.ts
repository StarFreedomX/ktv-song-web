import { shallowRef, type Component } from "vue";

interface SeasonalTheme {
  /** 写到根元素的 data-season，主题样式都以它为前缀。 */
  id: string;
  /** 按访客本地日期判断。 */
  inSeason: (now: Date) => boolean;
  /** 背景组件，样式和素材由它引入，用到时才下载。 */
  load: () => Promise<{ default: Component }>;
}

const themes: SeasonalTheme[] = [
  {
    id: "christmas",
    // 12 月 20 日至 27 日
    inSeason: (now) =>
      now.getMonth() === 11 && now.getDate() >= 20 && now.getDate() <= 27,
    load: () => import("./christmas/ChristmasScene.vue"),
  },
];

export function getSeasonalTheme(now = new Date()) {
  return themes.find((theme) => theme.inSeason(now));
}

/** 当前节日主题的背景组件，没有主题时为空。 */
export const seasonalScene = shallowRef<Component | null>(null);

let enabled = false;

export async function applySeasonalTheme(value: boolean) {
  enabled = value;
  const theme = value ? getSeasonalTheme() : undefined;
  // 装饰下载失败时保持普通界面
  const loaded = await theme?.load().catch(() => undefined);
  if (enabled !== value) return;

  seasonalScene.value = loaded?.default ?? null;
  const root = document.documentElement;
  if (theme && loaded) root.dataset.season = theme.id;
  else delete root.dataset.season;
}
