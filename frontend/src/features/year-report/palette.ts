/** 每个点歌人一种颜色，名牌和荧光棒用同一套。 */
const PEOPLE_COLORS = [
  "#ff5c97",
  "#5b93ff",
  "#ffdf2b",
  "#3fe6bd",
  "#c08bff",
  "#ff9a3d",
  "#ffffff",
  "#ffb0d3",
];
export const personColor = (index: number) =>
  PEOPLE_COLORS[index % PEOPLE_COLORS.length];
