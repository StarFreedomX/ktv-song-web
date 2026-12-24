import { coverUrl, loadImage, tileColor } from "../covers";
import { initialOf } from "../format";
import { SANS } from "../lettering";
import { isWideScreen } from "../motion";

const WIDTH = 232;
const HEIGHT = 145;
const GAP = 12;
const ROWS = 8;

export interface WallTile {
  cover: string;
  /** 封面加载失败时画首字；没有标题就跳过 */
  title?: string;
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return { canvas, context: canvas.getContext("2d")! };
}

function drawInitial(title: string) {
  const { canvas, context } = createCanvas(WIDTH, HEIGHT);
  context.fillStyle = tileColor(title);
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = "#fff";
  context.font = `900 96px ${SANS}`;
  context.textAlign = "center";
  context.fillText(initialOf(title), WIDTH / 2, 106);
  return canvas;
}

/** 印成双色：亮部染 light，暗部染 dark，封面之间的空隙保持透明。 */
function applyDuotone(
  context: CanvasRenderingContext2D,
  light: string,
  dark: string,
) {
  const { width, height } = context.canvas;
  const mask = createCanvas(width, height);
  mask.context.drawImage(context.canvas, 0, 0);
  for (const [mode, color] of [
    ["saturation", "#808080"],
    ["multiply", light],
    ["lighten", dark],
  ] as const) {
    context.globalCompositeOperation = mode;
    context.fillStyle = color;
    context.fillRect(0, 0, width, height);
  }
  context.globalCompositeOperation = "destination-in";
  context.drawImage(mask.canvas, 0, 0);
}

/** 画出铺满背景的封面行，每行内容重复两遍，平移一半即可无缝循环。 */
export async function createCoverWall(
  tiles: WallTile[],
  light: string,
  dark: string,
) {
  const images = (
    await Promise.all(
      tiles.map(
        async ({ cover, title }) =>
          (await loadImage(coverUrl(cover))) ??
          (title ? drawInitial(title) : null),
      ),
    )
  ).filter((image) => image !== null);
  if (!images.length) return [];

  const perRow = isWideScreen() ? 12 : 7;
  return Array.from({ length: ROWS }, (_, row) => {
    const { canvas, context } = createCanvas(
      (WIDTH + GAP) * perRow * 2,
      HEIGHT,
    );
    // 张数正好整除时每行错开一张，避免上下对齐成列
    const offset = row * perRow + (images.length % perRow ? 0 : row);
    for (let i = 0; i < perRow * 2; i++)
      context.drawImage(
        images[(offset + (i % perRow)) % images.length],
        i * (WIDTH + GAP),
        0,
        WIDTH,
        HEIGHT,
      );
    applyDuotone(context, light, dark);
    canvas.style.setProperty("--t", `${60 + (row % 3) * 14}s`);
    return canvas;
  });
}
