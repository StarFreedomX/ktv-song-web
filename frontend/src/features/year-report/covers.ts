import { hash } from "./format";

const TILE_COLORS = ["#ff3377", "#2f6bff", "#7a3bff", "#0fb79c", "#ff7a1f"];
const LOAD_TIMEOUT_MS = 8000;

/** 没有封面时用的色块颜色，同一标题固定一种。 */
export const tileColor = (title: string) =>
  TILE_COLORS[hash(title) % TILE_COLORS.length];

/** 让 B 站图片服务按显示尺寸返回缩略图。 */
export const coverUrl = (cover: string, large = false) =>
  cover && `${cover}@${large ? "800w_500h" : "288w_180h"}_1c.webp`;

/** 加载要画进画布的图：不带来源才不会被防盗链拦，跨域方式请求才能导出画布。 */
export function loadImage(url: string) {
  if (!url) return Promise.resolve(null);
  return new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.referrerPolicy = "no-referrer";
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
    setTimeout(() => resolve(null), LOAD_TIMEOUT_MS);
  });
}
