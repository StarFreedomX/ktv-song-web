import { createRandom, formatNumber } from "../format";
import { NUMERIC } from "../lettering";
import { fitCanvas, isWideScreen } from "../motion";

const COLORS = ["#ff3377", "#ffdf2b", "#5b93ff", "#3fe6bd", "#fff"];
const WHITE = COLORS.length - 1;

interface Dot {
  x: number;
  y: number;
  /** 飞入前的位置 */
  fromX: number;
  fromY: number;
  delay: number;
}

interface DotLayout {
  key: string;
  dots: Dot[][];
  step: number;
}

let cached: DotLayout | undefined;

/** 用正好 total 个点拼出 total 这个数字：二分找点距，再随机去掉多出来的。 */
function layoutDots(total: number, width: number, height: number): DotLayout {
  const key = `${total}@${width}x${height}`;
  if (cached?.key === key) return cached;
  const wide = isWideScreen();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  const text = formatNumber(total);
  const lines = wide
    ? [text]
    : [text.slice(0, 3), text.slice(3)].filter(Boolean);

  let size = wide ? Math.min(width * 0.27, height * 0.5) : width * 0.5;
  const setFont = () => (context.font = `400 ${size}px ${NUMERIC}`);
  setFont();
  const limit = width * (wide ? 0.86 : 0.9);
  while (Math.max(...lines.map((l) => context.measureText(l).width)) > limit) {
    size *= 0.97;
    setFont();
  }
  context.textAlign = "center";
  const top = (height * 0.76 - size * 1.75) / 2;
  lines.forEach((line, i) =>
    context.fillText(
      line,
      width / 2,
      wide ? height * 0.5 : top + size * (0.82 + i * 0.95),
    ),
  );

  const pixels = context.getImageData(0, 0, width, height).data;
  const place = (step: number) => {
    const points: [number, number][] = [];
    for (let y = 0, row = 0; y < height; y += step * 0.866, row++)
      for (let x = row % 2 ? step / 2 : 0; x < width; x += step)
        if (pixels[((y | 0) * width + (x | 0)) * 4 + 3] > 120)
          points.push([x, y]);
    return points;
  };
  let step = 1;
  let upper = 20;
  for (let i = 0; i < 22; i++) {
    const middle = (step + upper) / 2;
    if (place(middle).length >= total) step = middle;
    else upper = middle;
  }
  const points = place(step);
  const random = createRandom(7);
  while (points.length > total)
    points.splice((random() * points.length) | 0, 1);

  const colorAt = (x: number, y: number) =>
    wide
      ? [0.325, 0.52, 0.72].filter((edge) => x >= width * edge).length
      : (y > top + size * 0.99 ? 2 : 0) + (x > width * 0.52 ? 1 : 0);
  const dots: Dot[][] = COLORS.map(() => []);
  for (const [x, y] of points) {
    const angle = random() * Math.PI * 2;
    const distance = (0.5 + random()) * Math.max(width, height) * 0.7;
    dots[random() < 0.1 ? WHITE : colorAt(x, y)].push({
      x,
      y,
      fromX: width / 2 + Math.cos(angle) * distance,
      fromY: height / 2 + Math.sin(angle) * distance,
      delay: random() * 0.35,
    });
  }
  return (cached = { key, dots, step });
}

/** 提前算好点的位置，翻到这一页时不用等。 */
export const prepareDotNumber = (total: number) =>
  layoutDots(total, innerWidth, innerHeight);

/** 返回按进度绘制的函数，点从四周飞来拼成数字。 */
export function createDotNumber(canvas: HTMLCanvasElement, total: number) {
  const { context, width, height } = fitCanvas(canvas);
  const { dots, step } = layoutDots(total, width, height);
  const radius = step * 0.43;
  return (progress: number) => {
    context.clearRect(0, 0, width, height);
    dots.forEach((group, i) => {
      context.fillStyle = COLORS[i];
      context.beginPath();
      for (const { x, y, fromX, fromY, delay } of group) {
        const own = Math.max(0, Math.min(1, (progress - delay) / 0.65));
        const eased = 1 - (1 - own) ** 3;
        const nowX = fromX + (x - fromX) * eased;
        const nowY = fromY + (y - fromY) * eased;
        context.moveTo(nowX + radius, nowY);
        context.arc(nowX, nowY, radius, 0, Math.PI * 2);
      }
      context.fill();
    });
  };
}
