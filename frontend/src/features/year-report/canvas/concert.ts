import { createRandom } from "../format";
import { fitCanvas } from "../motion";

export const LIGHTS = ["#ff549a", "#ffe14c", "#65b5ff", "#48ffd0"];

function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, color + "00");
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

const star = new Path2D(
  "M0 -1Q.12 -.1 1 0Q.12 .1 0 1Q-.12 .1 -1 0Q-.12 -.1 0 -1Z",
);

export function sparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * 0.48;
  glow(ctx, 0, 0, r * 2, color);
  ctx.scale(r * 0.72, r);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#fff";
  ctx.fill(star);
  ctx.restore();
}

/** 舞台和观众席只画一次，数字聚拢时只需更新前景。 */
export function drawConcert(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  {
    span,
    center,
    digitHeight,
  }: { span: number; center: number; digitHeight: number },
) {
  const { context: ctx } = fitCanvas(canvas, width, height);
  const random = createRandom(1314);
  const color = () => LIGHTS[Math.floor(random() * LIGHTS.length)];
  const horizon = height * 0.82;
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 210; i++) {
    const x = width * random(),
      y = horizon * random();
    if (
      Math.abs(y - center) < digitHeight * 0.58 &&
      Math.abs(x - width / 2) < span * 0.52
    )
      continue;
    if (random() > 0.95) sparkle(ctx, x, y, 3 + random() * 6, color());
    else {
      ctx.fillStyle = color();
      ctx.globalAlpha = 0.12 + random() * 0.7;
      ctx.beginPath();
      ctx.arc(x, y, 0.3 + random() * 1.4, 0, 2 * Math.PI);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  ctx.globalAlpha = 0.16;
  LIGHTS.forEach((light, i) =>
    glow(
      ctx,
      width / 2 + (span * (i - 1.5)) / 4,
      center,
      digitHeight * 0.94,
      light,
    ),
  );
  for (let i = 0; i < 14; i++) {
    const x = (width * (i + 0.5)) / 14;
    const light = LIGHTS[(i + 2) % LIGHTS.length];
    const ray = ctx.createLinearGradient(0, horizon, 0, center);
    ray.addColorStop(0, light);
    ray.addColorStop(1, light + "00");
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = ray;
    const end = x + (x - width / 2) * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, horizon);
    ctx.lineTo(end + 36, 0);
    ctx.lineTo(end - 36, 0);
    ctx.fill();
    ctx.globalAlpha = 0.33;
    glow(ctx, x, horizon, 36, light);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#fff";
    ctx.fillRect(x - 1, horizon - 1, 2, 2);
  }

  // 前排的荧光棒更长，远处收成一条弧线。
  ctx.lineCap = "round";
  for (let i = 0; i < width * 1.3; i++) {
    const x = width * random();
    const depth = random();
    const y =
      horizon +
      height * (0.04 + 0.12 * depth ** 2 - 0.025 * ((2 * x) / width - 1) ** 2);
    const length = (1 + depth ** 2 * 10) * (0.4 + random() * 0.65);
    ctx.globalAlpha = (1 - 0.53 * depth) * (0.36 + random() * 0.55);
    ctx.strokeStyle = color();
    ctx.lineWidth = depth * 1.5 + 0.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + length * (random() - 0.5) * 1.3, y - length);
    ctx.stroke();
  }
}
