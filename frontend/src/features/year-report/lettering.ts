import "@fontsource-variable/noto-sans-sc/wght.css";
import "@fontsource/dela-gothic-one/latin-400.css";

import { textWidth } from "./format";

/*
 * 卡拉 OK 字幕风格的文字：渐变字、描边和外圈光。
 * 描边要按实际字宽排版，所以用到的字先加载好再量。
 */

export const SANS =
  '"Noto Sans SC Variable", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
export const NUMERIC = `"Dela Gothic One", ${SANS}`;

const FONT_TIMEOUT_MS = 6000;

/** 加载这些文字用到的字体分片；超时或失败就用系统字体。 */
export async function loadFonts(text: string) {
  const loads = Promise.allSettled([
    document.fonts.load(`900 40px ${SANS}`, text),
    document.fonts.load(`400 40px ${NUMERIC}`, "0123456789,"),
  ]);
  await Promise.race([
    loads,
    new Promise((resolve) => setTimeout(resolve, FONT_TIMEOUT_MS)),
  ]);
}

interface Skin {
  colors: string[];
  /** 渐变从左到右，默认从上到下 */
  horizontal?: boolean;
}

/** 角色色，取自 karaoke-studio 里常用的几套。 */
export const SKINS = {
  violet: { colors: ["#a58bff", "#5a2be6"] },
  pink: { colors: ["#ff97b4", "#ff6091", "#ff007e"] },
  ice: { colors: ["#22cdf5", "#3d93ff", "#6f6bff"] },
  blue: { colors: ["#4fc3ff", "#2f5bff"] },
  chorus: {
    colors: ["#ff6fbd", "#ff3fb0", "#e52bff", "#9b4dff"],
    horizontal: true,
  },
  indigo: { colors: ["#7d8bff", "#4a22e8"] },
  orange: { colors: ["#ff9d52", "#ff5418"] },
  rainbow: {
    colors: ["#ff5cb8", "#7d74ff", "#b86bf2", "#ff9f3d", "#ff6f61"],
    horizontal: true,
  },
  sun: { colors: ["#ffe640", "#ff9a1f"] },
} satisfies Record<string, Skin>;
export type SkinName = keyof typeof SKINS;
export const getSkin = (name: SkinName): Skin => SKINS[name];

let context: CanvasRenderingContext2D | undefined;
function measure(font: string, text: string) {
  context ??= document.createElement("canvas").getContext("2d")!;
  context.font = font;
  return context.measureText(text).width;
}

/** 字号为 100 时的宽度。 */
export const measureText = (text: string) => measure(`900 100px ${SANS}`, text);

/** 大数字每一位占的宽度，单位 em。 */
export const measureDigit = (char: string) =>
  measure(`400 100px ${NUMERIC}`, char) / 100 - 0.02;

/** 一句字幕走完的时间，秒。 */
export const singDuration = (text: string) =>
  Math.max(0.7, textWidth(text) * 0.085);

function mixColors(from: string, to: string, amount: number) {
  const channels = (color: string) =>
    [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const end = channels(to);
  const mixed = channels(from).map((value, i) =>
    Math.round(value + (end[i] - value) * amount),
  );
  return `rgb(${mixed.join(" ")})`;
}

function ringShadow(
  radius: number,
  steps: number,
  color: (y: number) => string,
) {
  return Array.from({ length: steps }, (_, i) => {
    const angle = (i / steps) * Math.PI * 2;
    const x = (Math.cos(angle) * radius).toFixed(3);
    const y = (Math.sin(angle) * radius).toFixed(3);
    return `${x}em ${y}em 0 ${color(Math.sin(angle))}`;
  }).join(",");
}

/** 文字外圈：上下两色过渡的描边，外面一层同色光。 */
export function outlineShadow(
  skin: SkinName,
  radius: number,
  glow: number,
  steps: number,
) {
  const { colors } = getSkin(skin);
  const last = colors.at(-1)!;
  const ring = ringShadow(radius, steps, (y) =>
    mixColors(colors[0], last, (y + 1) / 2),
  );
  return `${ring},0 0 ${glow}em ${last}`;
}

/** 单色细描边，用在粉底的正文上。 */
export const softShadow = ringShadow(0.09, 12, () => "#9c0a45");
