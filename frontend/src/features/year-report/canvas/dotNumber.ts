import { createRandom } from "../format";
import { NUMERIC } from "../lettering";
import { fitCanvas } from "../motion";
import { drawConcert, LIGHTS, sparkle } from "./concert";

const COLORS = [...LIGHTS, "#fff"];

interface Dot {
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  delay: number;
}

/** 逐位量字，去掉字形自带的边距。每位用一种灯色，窄屏也只排一行。 */
function numberMask(total: number, aspect: number) {
  const mask = document.createElement("canvas");
  mask.width = 1000;
  mask.height = Math.round(mask.width * aspect);
  const ctx = mask.getContext("2d", { willReadFrequently: true })!;
  ctx.font = `400 200px ${NUMERIC}`;
  const digits = [...String(total)].map((text) => {
    const m = ctx.measureText(text);
    return {
      text,
      left: m.actualBoundingBoxLeft,
      top: m.actualBoundingBoxAscent,
      width: m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
      height: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent,
    };
  });
  const gap = 16;
  const scale =
    (mask.width - gap * (digits.length - 1)) /
    digits.reduce((sum, digit) => sum + digit.width, 0);
  let left = 0;
  const edges = digits.map((digit) => {
    ctx.setTransform(scale, 0, 0, mask.height / digit.height, left, 0);
    ctx.fillText(digit.text, digit.left, digit.top);
    left += digit.width * scale + gap;
    return left - gap;
  });
  return {
    edges,
    width: mask.width,
    height: mask.height,
    pixels: ctx.getImageData(0, 0, mask.width, mask.height).data,
  };
}

/** 二分找点距，再随机去掉多余的点，保证一首歌对应一个光点。 */
function layoutDots(total: number, width: number, height: number) {
  const span = Math.min(width * 0.915, height * 1.8, 1030);
  const digitHeight = Math.min(span * 0.3, height * 0.44);
  const mask = numberMask(total, digitHeight / span);
  const scale = span / mask.width;
  const left = (width - span) / 2;
  // 横屏时往上挪，给舞台灯束留出空间。
  const center = Math.min(height / 2, height * 0.65 - digitHeight / 2);
  const top = center - digitHeight / 2;
  const positions: number[] = [];
  function place(step: number) {
    positions.length = 0;
    for (let y = 0, row = 0; y < mask.height; y += step * 0.866, row++)
      for (let x = row % 2 ? step / 2 : 0; x < mask.width; x += step)
        if (mask.pixels[((y | 0) * mask.width + (x | 0)) * 4 + 3] > 120)
          positions.push(x, y);
    return positions.length / 2;
  }
  let step = 0.5;
  let upper = mask.height;
  for (let i = 0; i < 20; i++) {
    const middle = (step + upper) / 2;
    if (place(middle) >= total) step = middle;
    else upper = middle;
  }
  place(step);
  const random = createRandom(7);
  while (positions.length > total * 2)
    positions.splice(Math.floor((random() * positions.length) / 2) * 2, 2);

  const dots: Dot[][] = COLORS.map(() => []);
  const glints: Dot[] = [];
  for (let i = 0; i < positions.length; i += 2) {
    const x = positions[i];
    const digit = mask.edges.findIndex((edge) => x <= edge);
    const angle = random() * Math.PI * 2;
    const distance = (0.5 + random()) * Math.max(width, height) * 0.7;
    const dot = {
      x: left + x * scale,
      y: top + positions[i + 1] * scale,
      fromX: width / 2 + Math.cos(angle) * distance,
      fromY: height / 2 + Math.sin(angle) * distance,
      delay: random() * 0.35,
    };
    dots[random() < 0.08 ? LIGHTS.length : digit % LIGHTS.length].push(dot);
    if (random() * total < 13) glints.push(dot);
  }
  return {
    dots,
    glints,
    radius: step * scale * 0.47,
    bounds: { span, center, digitHeight },
  };
}

export function createDotNumber(
  canvas: HTMLCanvasElement,
  stage: HTMLCanvasElement,
  total: number,
) {
  const { context, width, height } = fitCanvas(
    canvas,
    canvas.clientWidth,
    canvas.clientHeight,
  );
  const { dots, glints, radius, bounds } = layoutDots(total, width, height);
  drawConcert(stage, width, height, bounds);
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
    if (progress > 0.85) {
      context.globalAlpha = (progress - 0.85) / 0.15;
      for (const dot of glints)
        sparkle(context, dot.x, dot.y, 3 + dot.delay * 10, "#ffffff");
      context.globalAlpha = 1;
    }
  };
}
