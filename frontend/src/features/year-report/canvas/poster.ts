import { coverUrl, loadImage } from "../covers";
import { formatDay, formatNumber, initialOf, textWidth } from "../format";
import { getSkin, loadFonts, NUMERIC, SANS, type SkinName } from "../lettering";
import { MARK_STAR, MARK_STROKE } from "../mark";
import type { PersonReport } from "../types";
import { REPORT_YEAR } from "../yearReportApi";
import { fillHalftone, sampleHalftone } from "./halftone";

const WIDTH = 1080;
const HEIGHT = 1920;
const MARGIN = 70;
const COVER_HEIGHT = 1130;
const INK = "#1c0a2b";
const LABEL = "#7d5f7c";
/** 下半部放内容的范围 */
const FACTS_TOP = 1062;
const FACTS_HEIGHT = 728;
const MAX_GAP = 80;
const SONG_HEIGHT = 232;
const TILE_HEIGHT = 236;
const WIDE_TILE_HEIGHT = 176;
const RARE_HEIGHT = 145;
const RADIUS = 16;

/** 有封面的一项：左边封面，右边文字 */
interface SongFact {
  label: string;
  title: string;
  amount: string;
  cover: string;
  color: string;
}

/** 没有封面的一项：文字直接放在色块上 */
interface TileFact {
  label: string;
  value: string;
  count: number;
  unit: string;
  color: string;
}

interface TextOptions {
  font?: string;
  align?: CanvasTextAlign;
  /** 超宽时先缩小字号，缩到 minScale 还放不下就截断 */
  maxWidth?: number;
  minScale?: number;
  outline?: number;
  skin?: SkinName;
  /** 渐变字、白描边，再加一圈同色描边；默认是白字、渐变描边 */
  filled?: boolean;
}

function drawText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  {
    font = SANS,
    align = "left",
    maxWidth = Infinity,
    minScale = 0.5,
    outline = 0,
    skin,
    filled = false,
  }: TextOptions = {},
) {
  const setFont = (px: number) =>
    (context.font = `${font === NUMERIC ? 400 : 900} ${px}px ${font}`);
  const widthOf = (value: string) => context.measureText(value).width;
  context.textAlign = align;
  context.lineJoin = "round";
  setFont(size);
  if (widthOf(text) > maxWidth) {
    size = Math.max(
      size * minScale,
      ((size * maxWidth) / widthOf(text)) * 0.985,
    );
    setFont(size);
    if (widthOf(text) > maxWidth) {
      const chars = [...text];
      while (chars.length && widthOf(chars.join("") + "…") > maxWidth)
        chars.pop();
      text = chars.join("") + "…";
    }
  }

  let fill: string | CanvasGradient = color;
  if (outline) {
    let stroke: string | CanvasGradient = "#9c0a45";
    context.save();
    if (skin) {
      const { colors } = getSkin(skin);
      stroke = context.createLinearGradient(
        0,
        y - size * 0.86,
        0,
        y + size * 0.08,
      );
      for (const [i, stop] of colors.entries())
        stroke.addColorStop(i / (colors.length - 1), stop);
      context.shadowColor = colors.at(-1)!;
      context.shadowBlur = outline * 2.4;
    }
    context.strokeStyle = stroke;
    context.lineWidth = outline * (filled ? 2.9 : 2);
    context.strokeText(text, x, y);
    context.restore();
    if (filled) {
      context.strokeStyle = "#fff";
      context.lineWidth = outline * 2;
      context.strokeText(text, x, y);
      fill = stroke;
    }
  }
  context.fillStyle = fill;
  context.fillText(text, x, y);
  return widthOf(text);
}

function drawMark(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  color: string,
  outline = 0,
) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.lineJoin = "round";
  for (const path of [MARK_STROKE, MARK_STAR].map((d) => new Path2D(d))) {
    if (outline) {
      context.strokeStyle = "#fff";
      context.lineWidth = outline;
      context.stroke(path);
    }
    context.fillStyle = color;
    context.fill(path);
  }
  context.restore();
}

function collectFacts({
  first,
  biggest,
  partner,
  top,
  yearSong,
  onlyMine,
}: PersonReport) {
  let song: SongFact | null = null;
  if (yearSong)
    song = {
      label: "年度歌曲",
      title: top[0].title,
      amount: `${top[0].count} 场`,
      cover: top[0].cover,
      color: "#ff3377",
    };
  else if (first.song)
    song = {
      label: "今年第一首",
      title: first.song.title,
      amount: formatDay(first.date),
      cover: first.song.cover,
      color: "#ff3377",
    };

  const tiles: TileFact[] = [];
  if (biggest)
    tiles.push({
      label: "点得最多的一场",
      value: `${formatDay(biggest.date)}　${biggest.roomId}`,
      count: biggest.songs,
      unit: "首",
      color: "#2f6bff",
    });
  if (partner)
    tiles.push({
      label: "年度歌友",
      value: partner.name,
      count: partner.sessions,
      unit: "场",
      color: "#0fa98f",
    });

  const [rareSong] = onlyMine.songs;
  const rare: SongFact | null = rareSong
    ? {
        label: "只有我点过",
        title: rareSong.title,
        amount: `${onlyMine.count} 首`,
        cover: rareSong.cover,
        color: "#7a3bff",
      }
    : null;
  return { song, tiles, rare };
}

async function drawCover(
  context: CanvasRenderingContext2D,
  { title, cover, color }: SongFact,
  y: number,
  width: number,
  height: number,
) {
  const image = await loadImage(coverUrl(cover, true));
  context.save();
  context.beginPath();
  context.roundRect(MARGIN, y, width, height, RADIUS);
  context.fillStyle = color;
  context.fill();
  context.clip();
  if (image) context.drawImage(image, MARGIN, y, width, height);
  else {
    context.globalAlpha = 0.3;
    drawMark(
      context,
      MARGIN + width * 0.54,
      y - height * 0.32,
      height / 58,
      "#fff",
    );
    context.globalAlpha = 1;
    drawText(
      context,
      initialOf(title),
      MARGIN + width / 2,
      y + height * 0.77,
      height * 0.72,
      "#fff",
      { align: "center" },
    );
  }
  context.restore();
}

/** 这些位置不能断行：左括号后、单独的符号后、汉字与送假名之间、标点前 */
const NO_BREAK_AFTER = /(\p{Ps}|\s[\p{P}\p{S}])\s*$/u;
const NO_BREAK_BETWEEN =
  /\p{Script=Han}\n\p{Script=Hiragana}|\S\n(?!\p{Ps})[\p{P}\p{S}]/u;

/** 在词与词之间断成两行，两行尽量一样长，但第一行不超宽；断不开就还是一行。 */
function breakInTwo(text: string, maxFirstWidth: number) {
  let best = [text];
  let bestWidth = Infinity;
  const words = new Intl.Segmenter("ja", { granularity: "word" });
  for (const { index } of words.segment(text)) {
    const before = text.slice(0, index);
    const after = text.slice(index);
    const lines = [before.trim(), after.trim()];
    const [firstWidth, secondWidth] = lines.map(textWidth);
    const width = Math.max(firstWidth, secondWidth);
    if (
      !firstWidth ||
      firstWidth > maxFirstWidth ||
      width >= bestWidth ||
      NO_BREAK_AFTER.test(before) ||
      NO_BREAK_BETWEEN.test(`${before}\n${after}`)
    )
      continue;
    best = lines;
    bestWidth = width;
  }
  return best;
}

async function drawSong(
  context: CanvasRenderingContext2D,
  song: SongFact,
  y: number,
) {
  await drawCover(context, song, y, 372, SONG_HEIGHT);
  const x = MARGIN + 372 + 34;
  const maxWidth = WIDTH - MARGIN - x;
  drawText(context, song.label, x, y + 34, 31, LABEL);
  const lines =
    textWidth(song.title) > 10 ? breakInTwo(song.title, maxWidth / 46) : [];
  if (lines.length > 1)
    for (const [i, line] of lines.entries())
      drawText(context, line, x, y + 90 + i * 54, 46, INK, {
        maxWidth,
        minScale: 0.8,
      });
  else drawText(context, song.title, x, y + 118, 62, INK, { maxWidth });
  drawText(context, song.amount, x, y + SONG_HEIGHT - 7, 58, song.color);
}

function drawTile(
  context: CanvasRenderingContext2D,
  { label, value, count, unit, color }: TileFact,
  x: number,
  y: number,
  width: number,
) {
  const left = x + 30;
  const amount = formatNumber(count);
  context.save();
  context.beginPath();
  context.roundRect(x, y, width, TILE_HEIGHT, RADIUS);
  context.fillStyle = color;
  context.fill();
  context.clip();
  context.globalAlpha = 0.2;
  drawMark(context, x + width - 200, y - 22, 3.9, "#fff");
  context.globalAlpha = 1;
  drawText(context, label, left, y + 58, 31, "#fff");
  drawText(context, value, left, y + 122, 48, "#fff", { maxWidth: width - 60 });
  const amountWidth = drawText(context, amount, left, y + 206, 70, "#fff", {
    font: NUMERIC,
  });
  drawText(context, unit, left + amountWidth + 12, y + 206, 42, "#fff");
  context.restore();
}

/** 只有一块时占满整行，数字放右边 */
function drawWideTile(
  context: CanvasRenderingContext2D,
  { label, value, count, unit, color }: TileFact,
  y: number,
) {
  const width = WIDTH - 2 * MARGIN;
  const right = WIDTH - MARGIN - 34;
  context.save();
  context.beginPath();
  context.roundRect(MARGIN, y, width, WIDE_TILE_HEIGHT, RADIUS);
  context.fillStyle = color;
  context.fill();
  context.clip();
  context.globalAlpha = 0.2;
  drawMark(context, MARGIN + width * 0.56, y - 40, 3.6, "#fff");
  context.globalAlpha = 1;
  const unitWidth = drawText(context, unit, right, y + 128, 50, "#fff", {
    align: "right",
  });
  const amountWidth = drawText(
    context,
    formatNumber(count),
    right - unitWidth - 14,
    y + 128,
    112,
    "#fff",
    { font: NUMERIC, align: "right" },
  );
  drawText(context, label, MARGIN + 34, y + 62, 31, "#fff");
  drawText(context, value, MARGIN + 34, y + 128, 54, "#fff", {
    maxWidth: width - 68 - unitWidth - amountWidth - 44,
  });
  context.restore();
}

async function drawRare(
  context: CanvasRenderingContext2D,
  rare: SongFact,
  y: number,
) {
  await drawCover(context, rare, y, 232, RARE_HEIGHT);
  const x = MARGIN + 232 + 32;
  drawText(context, rare.label, x, y + 46, 31, LABEL);
  const amountWidth = drawText(
    context,
    rare.amount,
    WIDTH - MARGIN,
    y + 112,
    54,
    rare.color,
    { align: "right" },
  );
  drawText(context, rare.title, x, y + 112, 54, INK, {
    maxWidth: WIDTH - MARGIN - x - amountWidth - 30,
    minScale: 0.62,
  });
}

/** 分享图，1080×1920 的 PNG data URL。 */
export async function createPoster(person: PersonReport) {
  const title = `karalive ${REPORT_YEAR} 年度总结`;
  const { song, tiles, rare } = collectFacts(person);
  await loadFonts(
    [title, person.name, person.tag, "首场…", location.host]
      .concat(
        [song, rare, ...tiles].flatMap((fact) =>
          fact ? Object.values(fact).map(String) : [],
        ),
      )
      .join(""),
  );

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#ff3377";
  context.fillRect(0, 0, WIDTH, HEIGHT);

  // 上半部：封面网点
  const cover = person.top[0]?.cover || person.first.song?.cover || "";
  const grid = sampleHalftone(
    await loadImage(coverUrl(cover, true)),
    WIDTH,
    COVER_HEIGHT,
    15,
    (sample, columns, rows) => {
      const gradient = sample.createLinearGradient(0, 0, 0, rows);
      gradient.addColorStop(0, "#fff");
      gradient.addColorStop(1, "#000");
      sample.fillStyle = gradient;
      sample.fillRect(0, 0, columns, rows);
    },
  );
  fillHalftone(context, grid, "#b80d52");
  drawMark(context, 790, 20, 3.1, "#ffc400", 5);
  drawText(context, title, MARGIN, 118, 46, "#fff", { outline: 7 });
  drawText(
    context,
    person.name,
    MARGIN,
    textWidth(person.name) > 8 ? 272 : 300,
    84,
    "#fff",
    { maxWidth: 680, outline: 8, skin: "blue" },
  );
  context.save();
  context.translate(64, 560);
  context.rotate(-0.052);
  drawText(context, person.tag, 0, 0, 226, "#fff", {
    maxWidth: 940,
    outline: 17,
    skin: "sun",
    filled: true,
  });
  context.restore();
  const sessions = person.sessions.length;
  const songsWidth = drawText(
    context,
    formatNumber(person.songs),
    62,
    872,
    300,
    "#fff",
    {
      font: NUMERIC,
      maxWidth: sessions > 1 ? 600 : 760,
      outline: 14,
      skin: "blue",
    },
  );
  drawText(context, "首", 62 + songsWidth + 28, 872, 74, "#fff", {
    outline: 8,
    skin: "blue",
  });
  if (sessions > 1)
    drawText(context, `${sessions} 场`, WIDTH - 62, 872, 74, "#fff", {
      align: "right",
      outline: 8,
      skin: "blue",
    });

  // 下半部：斜切白底
  context.fillStyle = "#fff";
  context.beginPath();
  context.moveTo(0, 1010);
  context.lineTo(WIDTH, 930);
  context.lineTo(WIDTH, HEIGHT);
  context.lineTo(0, HEIGHT);
  context.fill();
  const sections: { height: number; draw(y: number): unknown }[] = [];
  if (song)
    sections.push({
      height: SONG_HEIGHT,
      draw: (y) => drawSong(context, song, y),
    });
  if (tiles.length > 1)
    sections.push({
      height: TILE_HEIGHT,
      draw(y) {
        for (const [i, tile] of tiles.entries())
          drawTile(context, tile, MARGIN + i * 480, y, 460);
      },
    });
  else if (tiles.length)
    sections.push({
      height: WIDE_TILE_HEIGHT,
      draw: (y) => drawWideTile(context, tiles[0], y),
    });
  if (rare)
    sections.push({
      height: RARE_HEIGHT,
      draw: (y) => drawRare(context, rare, y),
    });

  const space =
    FACTS_HEIGHT - sections.reduce((sum, { height }) => sum + height, 0);
  const gaps = sections.length - 1;
  const gap = Math.min(MAX_GAP, space / gaps);
  let y = FACTS_TOP + (space - gap * gaps) / 2;
  for (const { height, draw } of sections) {
    await draw(y);
    y += height + gap;
  }
  drawText(context, location.host, MARGIN, HEIGHT - 46, 32, LABEL);
  return canvas.toDataURL("image/png");
}
