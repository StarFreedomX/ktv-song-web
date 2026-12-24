import { coverUrl, loadImage } from "../covers";
import { SANS } from "../lettering";
import { fitCanvas, isWideScreen } from "../motion";

/** 网点行距与列距之比，错位排列后接近六角形。 */
const ROW_RATIO = 0.88;

export interface HalftoneGrid {
  columns: number;
  rows: number;
  step: number;
  /** 每个网点的深浅，0 最亮，1 最暗，已按画面拉满对比 */
  darkness: Float32Array;
}

/** 把一张图缩成网点的深浅；没有图时由 fallback 画底稿。 */
export function sampleHalftone(
  image: HTMLImageElement | null,
  width: number,
  height: number,
  step: number,
  fallback: (
    context: CanvasRenderingContext2D,
    columns: number,
    rows: number,
  ) => void,
): HalftoneGrid {
  const columns = Math.ceil(width / step) + 2;
  const rows = Math.ceil(height / step / ROW_RATIO) + 2;
  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  if (image) {
    const scale = Math.max(columns / image.width, rows / image.height);
    const w = image.width * scale;
    const h = image.height * scale;
    context.drawImage(image, (columns - w) / 2, (rows - h) / 2, w, h);
  } else fallback(context, columns, rows);

  const pixels = context.getImageData(0, 0, columns, rows).data;
  const light = new Float32Array(columns * rows).map(
    (_, i) =>
      (pixels[i * 4] * 0.3 +
        pixels[i * 4 + 1] * 0.59 +
        pixels[i * 4 + 2] * 0.11) /
      255,
  );
  const low = light.reduce((a, b) => Math.min(a, b), 1);
  const high = light.reduce((a, b) => Math.max(a, b), 0);
  return {
    columns,
    rows,
    step,
    darkness: light.map((value) => 1 - (value - low) / (high - low || 1)),
  };
}

export function fillHalftone(
  context: CanvasRenderingContext2D,
  { columns, rows, step, darkness }: HalftoneGrid,
  color: string,
  scaleAt: (x: number, y: number) => number = () => 1,
) {
  context.fillStyle = color;
  context.beginPath();
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      const x = column * step + (row % 2 ? step / 2 : 0);
      const y = row * step * ROW_RATIO;
      const dark = darkness[row * columns + column];
      const radius = (0.12 + 0.88 * dark ** 0.8) * step * 0.54 * scaleAt(x, y);
      if (radius <= 0.5) continue;
      context.moveTo(x + radius, y);
      context.arc(x, y, radius, 0, Math.PI * 2);
    }
  context.fill();
}

/** 用小图里鲜明的颜色估算色相。无封面或近似灰度时沿用默认蓝色。 */
function coverHue(image: HTMLImageElement | null) {
  if (!image) return 218;
  const sample = document.createElement("canvas");
  sample.width = 24;
  sample.height = 15;
  const ctx = sample.getContext("2d")!;
  ctx.drawImage(image, 0, 0, sample.width, sample.height);
  const { data } = ctx.getImageData(0, 0, sample.width, sample.height);
  let x = 0,
    y = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2];
    // 三个通道沿色环相隔 120°，灰色相互抵消。
    x += r - (g + b) / 2;
    y += (Math.sqrt(3) / 2) * (g - b);
  }
  return Math.hypot(x, y) < sample.width * sample.height * 6
    ? 218
    : Math.round((Math.atan2(y, x) * 180) / Math.PI);
}

/** 年度歌曲页背景：封面网点，按进度从中心向外铺开。 */
export async function createHalftoneBackground(
  canvas: HTMLCanvasElement,
  cover: string,
  title: string,
) {
  const image = await loadImage(coverUrl(cover, true));
  const { context, width, height } = fitCanvas(canvas);
  const grid = sampleHalftone(
    image,
    width,
    height,
    isWideScreen() ? 11 : 8.5,
    (sample, columns, rows) => {
      sample.fillStyle = "#fff";
      sample.fillRect(0, 0, columns, rows);
      sample.fillStyle = "#000";
      sample.font = `900 ${columns * 0.9}px ${SANS}`;
      sample.textAlign = "center";
      [...title]
        .slice(0, 3)
        .forEach((char, i) =>
          sample.fillText(char, columns / 2, columns * (0.85 + i * 0.82)),
        );
    },
  );
  const reach = Math.hypot(width, height) / 2;
  const draw = (progress: number) => {
    context.clearRect(0, 0, width, height);
    fillHalftone(context, grid, "#100a2e", (x, y) => {
      const distance = Math.hypot(x - width / 2, y - height / 2) / reach;
      return Math.max(0, Math.min(1, (progress * 1.6 - distance) * 1.8));
    });
  };
  return { draw, hue: coverHue(image) };
}
