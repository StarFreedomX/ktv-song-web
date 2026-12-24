export const formatNumber = (n: number) => n.toLocaleString("en-US");

export function formatDay(date: string) {
  const [, month, day] = date.split("-");
  return `${+month}月${+day}日`;
}

/** 估算文字宽度，以一个汉字为 1。 */
export const textWidth = (text: string) =>
  [...text].reduce(
    (sum, char) => sum + (/[\u2e80-\uffef]/.test(char) ? 1 : 0.6),
    0,
  );

/** 图块上代替封面的字：标题里的第一个文字或数字。 */
export const initialOf = (title: string) =>
  [...title.replace(/[^\p{L}\p{N}]/gu, "")][0] ?? "♪";

export const hash = (text: string) =>
  [...text].reduce((sum, c) => (sum * 31 + c.codePointAt(0)!) >>> 0, 7);

/** 同一份数据每次画出来都一样的伪随机数，范围 [0, 1)。 */
export function createRandom(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
