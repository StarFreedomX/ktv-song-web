export const prefersReducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

export const scrollBehavior = (): ScrollBehavior =>
  prefersReducedMotion() ? "auto" : "smooth";

/** 逐帧回调 0→1 的进度；减弱动态效果时直接到终点。 */
export function tween(
  duration: number,
  onProgress: (progress: number) => void,
) {
  if (prefersReducedMotion()) return onProgress(1);
  const start = performance.now();
  const step = (now: number) => {
    const progress = Math.max(0, Math.min(1, (now - start) / duration));
    onProgress(progress);
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export const isWideScreen = () => innerWidth >= 800;

/** 画布按屏幕像素密度放大，最多 2 倍。 */
export function fitCanvas(canvas: HTMLCanvasElement) {
  const ratio = Math.min(2, devicePixelRatio || 1);
  const width = innerWidth;
  const height = innerHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const context = canvas.getContext("2d")!;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { context, width, height };
}
