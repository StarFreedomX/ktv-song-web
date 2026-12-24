import type { Song } from "@/types";

/*
 * 点歌记录里只有视频标题，没有歌名字段。这里从标题认出歌名和歌手，
 * 并把同一首歌的不同视频归到一起：先拆段，去掉伴奏、字幕一类的附注，
 * 再把与很多不同段落搭配出现的段当作歌手，剩下的里面挑歌名。
 */

/** 不可能是歌名的段：版本、字幕、画质、用途等附注。 */
const NOISE =
  /^(p\d+|.{0,6}(伴奏|人声|原唱|和声|注音|字幕|投屏|卡拉ok|カラオケ|カラマス|ニコカラ|nicokara|karaoke).*|(on|off)?_?\s*vocal.*|vocal cut|(official|官方)?\s*(music video|mv|live|audio|pv|video|完整版|full).*|cd.?live.*|.*(4k|60fps|hi-?res|无损|自制|双语|中字|练习用|纯k|高音质|1080p|高清|修复|翻唱|cover|ver\.?|version|投影|歌词|罗马音|假名|无人声|现场|试听|演唱会|\d(st|nd|rd|th)\b.*).*|(op|ed|ost|插曲|主题曲|片尾曲|片头曲)\d*|\d{1,2}|tv.*|.*(动画|动漫|アニメ|主题歌|主題歌).*|bang ?dream!?|love ?live!?.*|gbp cover|instrumental|inst\.?|short|size|game size|off|on|me|ep|mad|静止画mad|flac|bilibili|哔哩哔哩|官方|教程.*|日推.*|补档|游戏|版|本家.*|手书|分配|迫真|司凤版|替换原曲|closing|歌ってみた|コール|原声|瑞声|定制视频|原创pv付|中日|日语|国语|粤语|日语分解学习|ゲーム|pcゲーム|\*3\*|绘希|鱼韵.*|wovop|\d+bit|[\d.]+khz|8k超清|albemuth|mochari|.*百万豪装录音棚.*|.*(专辑|合集|串烧|采样|音质|音频|伴奏|分解).*|765pro.*|第.*季.*|初投稿|feat\..*|cv[:：].*|.*(cv[:：]).*)$/i;
/** 标题里夹带的动画、公演场次，拆段前先去掉。 */
const SERIES =
  /TV动画(第.季)?\s*(OP|ED|插曲|主题曲)?\d*|TVアニメ\S*|\s(ML|SC|MOIW|CG|LL)\s?\d+(st|nd|rd|th)?\S*.*$|\s(DAY|Day)\s?\d.*$|\s(BDP|GBP|Bdp) (COVER|cover|Cover)/g;
const SEPARATOR =
  /\s[-–—―_|]+\s?|\s?[-–—―_|]+\s|——+|[/|]|(?<=[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}!.])-(?=\S)|(?<=\S)-(?=[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}])|(?<=\w)-(?=(?:Poppin|Roselia|MyGO|Ave|Morfonica|Afterglow|Pastel|RAISE)\b)/giu;
/** 排在歌名前的作品名，挑歌名时降低优先级。 */
const WORK_NAME =
  /(op|ed)\d*$|^(原神|明日方舟|崩坏|偶像大师|白色相簿|孤独摇滚)/i;

const words = (text: string) => new Set(text.trim().split(/\s+/).map(flatten));

/** 出现次数不够多、规则认不出来的歌手和组合。 */
const KNOWN_ARTISTS = words(`
  mygo avemujica roselia poppinparty afterglow morfonica
  raiseasuilen pastelpalettes ヨルシカ ずっと真夜中でいいのに 米津玄師 aimer lisa
  yoasobi vaundy kinggnu supercell 初音ミク 陈奕迅 陳奕迅 周杰伦 周杰倫 aqours
  μs liella nijigasaki millsage 蓮ノ空女学院スクールアイドルクラブ 莲之空 ado
  鈴木このみ 洛天依 花譜 ヰ世界情緒 official髭男dism mrsgreenapple reona claris
  fripside スリーズブーケ cerisebouquet dollchestra みらくらぱーく 大橋彩香 愛美
  radwimps egoist あたらよ 张震岳 大桥彩香 爱美 中岛由贵 あいみょん 爱缪 aimyon 藤井風
  藤井风 優里 忘れらんねえよ fhána backnumber 葛城リーリヤ 月村手毬 椎名林檎 内田真礼 邓紫棋
  薛之谦 林俊杰 乐正绫 蓮ノ空 莲之空女学院 莲之空 hellohappyworld 梦限大mewtype
  夢限大みゅーたいぷ tmrevolution aiscream フレデリック ヒトリエ liyuu 伊藤彩沙 土屋李央
  桐谷華 朝香果林 冬马和纱 陈绮贞 beyond 五月天 许嵩 星街すいせい 凋叶棕 星尘 ずとまよ 夜鹿
  yorushika hatsuboshigakuen cinderellagirls シャニマス シャイニーカラーズ
  lesca lilywhite edelnote miracrapark kotoha 花たん 茶太 eufonius
  橋本みゆき フランシュシュ garetht 张敬轩 machico 平野綾 初星学園 初星学园 サカナクション
  sakanaction 結束バンド 鹿乃 mili lia 麻枝准 水樹奈々 kotoko スタァライト九九組
  小寺可南子 霜月はるか 放課後ティータイム kalafina bibi 大塚紗英 oneokrock 米澤円 紫咲ほたる
  suara 海伊 牧野由依 梶浦由记 大石昌良 美郷あき 小木曽雪菜 司马 rita トゲナシトゲアリ love
  guiltykiss 言和 梦限大 虹ヶ咲学園スクールアイドル同好会 ハロハピ wowaka deco27 ナブナ
  nbuna back 柚木凉香 宇多田ヒカル ワルキューレ 陶喆 fujiikaze ふじいかぜ 藤井风我老公
`);
/** 容易被规则当成歌手的歌名。 */
const KNOWN_SONGS = words(`
  キズナミュージック♪ 春日影 イエスタデイ FIRE_BIRD 深愛 一番の宝物 礎の花冠 VIOLET_LINE
  硝子の花園 Dye_the_sky secret_base 歌に形はないけれど 届かない恋 雑踏、僕らの街 ライトダンス
  CiRCLE_THANKS_MUSiC♪ 自己肯定感爆上げ↑↑しゅきしゅきソング アルストロメリア LOUDER
  BLACK_SHOUT START:DASH!! それは僕たちの奇跡 VIVID_BAD_SQUAD Agitato
`);
/** 同一段文字与这么多不同的段搭配出现过，就当作歌手。 */
const ARTIST_MIN_PARTNERS = 9;

const OPEN_BRACKETS = "【「『《([〖<";
const CLOSE_BRACKETS = "】」』》)]〗>";

interface Segment {
  text: string;
  key: string;
  /** 所在括号，没有则为空 */
  bracket: string;
}

export type Tally = Map<string, number>;

export function count(tally: Tally, key: string) {
  tally.set(key, (tally.get(key) ?? 0) + 1);
}

/** 出现最多的一项，次数相同取先出现的。 */
export function mostCommon(tally: Tally | undefined) {
  let best = "";
  let max = 0;
  tally?.forEach((n, key) => {
    if (n > max) [best, max] = [key, n];
  });
  return best;
}

export function getOrCreate<K, V>(map: Map<K, V>, key: K, create: () => V): V {
  let value = map.get(key);
  if (value === undefined) map.set(key, (value = create()));
  return value;
}

function flatten(text: string) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function decodeEntities(text: string) {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(+code))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function splitTitle(title: string): Segment[] {
  const text = decodeEntities(title)
    .normalize("NFKC")
    .replace(SERIES, " ")
    .replace(/(?<=\p{L})_|_(?=\p{L})/gu, " - ")
    .replace(/ *⧸ */g, " / ")
    .replace(SEPARATOR, "\u0001");
  const raw: { text: string; bracket: string }[] = [];
  let buffer = "";
  let bracket = "";
  const flush = () => {
    if (buffer.trim()) raw.push({ text: buffer.trim(), bracket });
    buffer = "";
  };
  for (const char of text) {
    if (OPEN_BRACKETS.includes(char)) {
      flush();
      bracket = char;
    } else if (CLOSE_BRACKETS.includes(char)) {
      flush();
      bracket = "";
    } else if (char === "\u0001") flush();
    else buffer += char;
  }
  flush();
  return raw
    .map((segment) => ({
      ...segment,
      text: segment.text.replace(/^[\s:：·,，.]+|[\s:：·,，]+$/g, ""),
      key: flatten(segment.text),
    }))
    .filter((segment) => segment.key);
}

export function getBvid(song: Song) {
  return /BV\w{10}/.exec(song.url || "")?.[0] ?? "";
}

/** 同一视频的同一分 P 视为同一条；bilibili:// 的 page 从 0 起，网页链接的 p 从 1 起。 */
function getVideoId(song: Song) {
  const bvid = getBvid(song);
  if (!bvid) return song.url || song.title;
  const page = /[?&]page=(\d+)/.exec(song.url);
  const p = /[?&]p=(\d+)/.exec(song.url);
  return `${bvid}:${page ? +page[1] : p ? +p[1] - 1 : 0}`;
}

export interface SongIndex {
  /** 同一首歌的不同视频得到同一个键 */
  keyOf(song: Song): string;
  /** 视频标题里认出的歌手，没有则为空 */
  artistOf(song: Song): string;
  titleOf(key: string): string;
  /** 标题里只剩附注或歌手名时认不出歌名，不能当歌名展示 */
  isRecognized(key: string): boolean;
}

export function indexSongs(songs: readonly Song[]): SongIndex {
  const titlesByVideo = new Map<string, Tally>();
  for (const song of songs)
    count(
      getOrCreate(titlesByVideo, getVideoId(song), () => new Map()),
      song.title,
    );
  const videoTitles = new Map(
    [...titlesByVideo].map(([id, titles]) => [id, mostCommon(titles)]),
  );

  // 分 P 名：同一视频出现过至少 3 个分 P 名，才说明分 P 名就是歌名
  const partNames = new Map<string, Set<string>>();
  for (const [id, title] of videoTitles) {
    const part = /\s-\sP\d+\s+(.+)$/.exec(title);
    if (part)
      getOrCreate(partNames, id.split(":")[0], () => new Set()).add(part[1]);
  }
  const workTitle = (id: string, title: string) => {
    const part = /^(.*?)\s-\sP\d+(?:\s+(.+))?$/.exec(title);
    if (!part) return title;
    const name = (part[2] || "").replace(/^\d+[.、\s]*/, "");
    const isCollection = (partNames.get(id.split(":")[0])?.size ?? 0) >= 3;
    return name && isCollection && !NOISE.test(name) ? name : part[1];
  };

  const segmentsByVideo = new Map<string, Segment[]>();
  const partners = new Map<string, Set<string>>();
  const frequency: Tally = new Map();
  for (const [id, title] of videoTitles) {
    const segments = splitTitle(workTitle(id, title));
    segmentsByVideo.set(id, segments);
    const keys = new Set(segments.map((segment) => segment.key));
    for (const key of keys) {
      count(frequency, key);
      const others = getOrCreate(partners, key, () => new Set());
      for (const other of keys) if (other !== key) others.add(other);
    }
  }
  const isArtist = (key: string) =>
    !KNOWN_SONGS.has(key) &&
    (KNOWN_ARTISTS.has(key) ||
      (partners.get(key)?.size ?? 0) >= ARTIST_MIN_PARTNERS);

  const score = ({ key, text, bracket }: Segment, index: number) =>
    Math.min(3, Math.log2(frequency.get(key) ?? 1) * 1.6) -
    index * 0.9 +
    (bracket && "「『《".includes(bracket) ? 1.1 : 0) -
    (bracket && "([".includes(bracket) ? 1.2 : 0) -
    (text.length > 34 ? 1.5 : 0) +
    (KNOWN_SONGS.has(key) ? 3 : 0) -
    (WORK_NAME.test(text) ? 2 : 0);

  /** 「歌名 + 附注」并回已有的歌名。 */
  const findBaseKey = ({ key, text }: Segment) => {
    for (let length = key.length - 1; length >= 6; length--) {
      const base = key.slice(0, length);
      const boundary = text.normalize("NFKC").slice(length - 1, length + 6);
      if (
        (frequency.get(base) ?? 0) >= 2 &&
        !isArtist(base) &&
        /[^\p{L}\p{N}]/u.test(boundary)
      )
        return base;
    }
    return undefined;
  };

  const keys = new Map<string, string>();
  const artists = new Map<string, string>();
  const titles = new Map<string, Tally>();
  const unrecognized = new Set<string>();
  for (const [id, segments] of segmentsByVideo) {
    const best = segments
      .filter(
        ({ key, text }) =>
          !NOISE.test(text) && !isArtist(key) && key.length > 1,
      )
      .map((segment, index) => ({ segment, score: score(segment, index) }))
      .sort((a, b) => b.score - a.score)[0]?.segment;

    let key: string;
    if (best) {
      const baseKey = findBaseKey(best);
      key = baseKey ?? best.key;
      if (!baseKey)
        count(
          getOrCreate(titles, key, () => new Map()),
          best.text,
        );
    } else {
      const title = videoTitles.get(id)!;
      const fallback =
        segments.find(({ text }) => !NOISE.test(text)) ?? segments[0];
      key = fallback?.key ?? (flatten(title) || id);
      unrecognized.add(key);
      count(
        getOrCreate(titles, key, () => new Map()),
        fallback?.text ?? title,
      );
    }
    keys.set(id, key);
    const artist = segments.find(
      (segment) => segment.key !== key && KNOWN_ARTISTS.has(segment.key),
    );
    if (artist) artists.set(id, artist.text);
  }

  return {
    keyOf: (song) => keys.get(getVideoId(song))!,
    artistOf: (song) => artists.get(getVideoId(song)) ?? "",
    titleOf: (key) => mostCommon(titles.get(key)) || key,
    isRecognized: (key) => !unrecognized.has(key),
  };
}
