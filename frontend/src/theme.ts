import type { RoomSettings } from "@/types";

const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

// 浏览器顶栏、底栏的颜色取页面底色，随主题切换。
export function syncThemeColor() {
  const meta = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]',
  );
  if (meta) meta.content = getComputedStyle(document.body).backgroundColor;
}

// 首屏由 index.html 内联脚本设置 data-theme，这里处理设置变更。
export function applyTheme(theme: RoomSettings["theme"]) {
  const root = document.documentElement;
  if (theme === "system") delete root.dataset.theme;
  else root.dataset.theme = theme;
  syncThemeColor();
}

darkQuery.addEventListener("change", syncThemeColor);
