import type { Song } from "@/types";

export const insertModes = ["rotation", "tail"] as const;
export type InsertMode = (typeof insertModes)[number];

export const isInsertMode = (value: unknown): value is InsertMode =>
  insertModes.includes(value as InsertMode);

// 最长不递减子序列的下标，跳过负数。多条同长时偏向结尾值更小的一条。
const longestNonDecreasingIndices = (values: number[]) => {
  const prev = new Array<number>(values.length).fill(-1);
  const tails: number[] = [];
  values.forEach((value, i) => {
    if (value < 0) return;
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (values[tails[mid]] <= value) lo = mid + 1;
      else hi = mid;
    }
    if (lo > 0) prev[i] = tails[lo - 1];
    tails[lo] = i;
  });
  const result: number[] = [];
  for (let i = tails.at(-1) ?? -1; i !== -1; i = prev[i]) result.push(i);
  return result.reverse();
};

/**
 * 轮流插入的位置。每首待唱的轮次是同一点歌人排在它前面的待唱数，
 * 同一轮内按点歌人在待唱中首次出现的先后排，新点歌人排在最后。
 * 新一轮从队尾开始，补入已有轮次的歌不能越过该轮起点之前的歌。
 * 按（轮次，先后）取最长不递减子序列作为正常轮流顺序，
 * 新歌排在其中最后一首不晚于它的歌之后，且不早于点歌人自己的待唱。
 * 没有点歌人的歌无法归属，追加到队尾。
 */
export const getRotationInsertIndex = (
  queued: readonly Song[],
  addedBy: string | undefined,
) => {
  const singer = addedBy?.trim();
  if (!singer) return queued.length;
  const names = queued.map((song) => song.addedBy?.trim() || "");
  const seats = new Map<string, number>();
  for (const name of [...names, singer])
    if (name && !seats.has(name)) seats.set(name, seats.size);
  const keyOf = (name: string, round: number) =>
    round * seats.size + seats.get(name)!;

  const counts = new Map<string, number>();
  const roundStarts: number[] = [0]; // 首轮从队首开始，兼容只有匿名歌曲的队列。
  let ownLast = -1;
  const keys = names.map((name, i) => {
    if (!name) return -1;
    if (name === singer) ownLast = i;
    const round = counts.get(name) ?? 0;
    counts.set(name, round + 1);
    roundStarts[round] ??= i;
    return keyOf(name, round);
  });
  const newRound = counts.get(singer) ?? 0;
  const roundStart = roundStarts[newRound];
  if (roundStart === undefined) return queued.length;

  const key = keyOf(singer, newRound);
  let index = 0;
  for (const i of longestNonDecreasingIndices(keys)) {
    if (keys[i] > key) break;
    index = i + 1;
  }
  return Math.max(index, ownLast + 1, roundStart);
};
