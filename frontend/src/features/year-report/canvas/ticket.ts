import { createRandom } from "../format";
import { sparkle } from "./concert";
import { fitCanvas } from "../motion";

/** 复用封面墙上已着色的图片，只绘制票面和背景能看到的区域。 */
export function drawTicket(
  poster: HTMLCanvasElement,
  backdrop: HTMLCanvasElement,
  rows: HTMLCanvasElement[],
) {
  const print = poster.getContext("2d")!;
  print.clearRect(0, 0, poster.width, poster.height);
  print.save();
  print.translate(-65, 68);
  print.rotate(-0.18);
  rows
    .slice(0, 4)
    .forEach((row, i) =>
      print.drawImage(
        row,
        420 - (i % 2) * 130,
        0,
        1190,
        row.height,
        0,
        (i - 1) * 147,
        1190,
        row.height,
      ),
    );
  print.restore();

  const { context: ctx, width, height } = fitCanvas(backdrop);
  const rowHeight = Math.min(220, Math.max(105, height * 0.19));
  const step = rowHeight + 8;
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate((-14 * Math.PI) / 180);
  ctx.globalAlpha = 0.2;
  rows.forEach((row, i) => {
    ctx.drawImage(
      row,
      -width * 0.8,
      (i - rows.length / 2) * step,
      (row.width * rowHeight) / row.height,
      rowHeight,
    );
  });
  ctx.restore();
  ctx.globalCompositeOperation = "destination-in";
  const fade = ctx.createLinearGradient(0, 0, 0, height);
  fade.addColorStop(0, "#000");
  fade.addColorStop(0.5, "transparent");
  fade.addColorStop(1, "#000");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = "source-over";

  const random = createRandom(2026);
  const colors = ["#ff98d2", "#9acbff", "#ffffe7", "#9af2ff"];
  for (let i = 0; i < (width * height) / 3800; i++) {
    const x = width * random();
    const y = height * random();
    const radius = random();
    ctx.globalAlpha = radius * 0.75;
    const color = colors[i % colors.length];
    if (radius > 0.95) sparkle(ctx, x, y, 7, color);
    else {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, radius * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
