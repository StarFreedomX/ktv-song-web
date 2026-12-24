import type { ArchiveRow } from "@/archiveStore";
import type { Song } from "@/types";
import {
  count,
  getBvid,
  getOrCreate,
  indexSongs,
  mostCommon,
  type Tally,
} from "./songIndex";

const HOUR = 60 * 60 * 1000;
/** 日期按北京时间算，不跟随服务器时区。 */
const TIMEZONE_OFFSET = 8 * HOUR;
/** 同一房间隔这么久没人点歌，再点就算另一场。 */
const SESSION_GAP = 8 * HOUR;
const MIN_SESSION_SONGS = 6;
/** 测试用的视频和链接，不算歌。 */
const JUNK_TITLE = /弹幕测试|live\.nulla/;
/** 很多人共用的昵称，不当成同一个歌友。 */
const SHARED_NICKNAME = /^(\d{1,3}|.|匿名.*|system|\?+|a+)$/iu;
/** 分P 名、编号或几首歌连写的标题，不放进只有一行的歌名格子。 */
const AWKWARD_TITLE = /^\d+$|^cv|khz|歌名:|&.*&|\b(op|ed)\d*$/i;
const TITLE_MAX_LENGTH = 26;
const TOP_SONGS = 5;
/** 至少在这么多场里点过，才算年度歌曲。 */
const YEAR_SONG_MIN_SESSIONS = 2;
const WALL_COVERS = 36;
const ONLY_MINE_SHOWN = 12;
const COMPANIONS_SHOWN = 24;
const SHARED_SONGS_SHOWN = 3;

export interface ReportSong {
  title: string;
  bvid: string;
}

export interface RankedSong extends ReportSong {
  artist: string;
  count: number;
}

export interface SiteReport {
  songs: number;
  sessions: number;
  people: number;
  uniqueSongs: number;
  top: RankedSong[];
}

export interface PersonSession {
  date: string;
  roomId: string;
  songs: number;
}

export interface PersonReport {
  name: string;
  songs: number;
  uniqueSongs: number;
  /** 点歌数超过了百分之多少的人 */
  percentile: number;
  tag: string;
  first: Omit<PersonSession, "songs"> & { song: ReportSong | null };
  sessions: PersonSession[];
  biggest: (PersonSession & { total: number; companions: string[] }) | null;
  partner: {
    name: string;
    sessions: number;
    sharedCount: number;
    shared: ReportSong[];
  } | null;
  /** 同一场里多次点同一首只算一次 */
  top: RankedSong[];
  /** 至少在两场里点过的最常点的歌，即 top[0] */
  yearSong: {
    /** 房间开了不止一天时没有准确日期 */
    firstDate: string;
    otherPeople: number;
    siteRank: number;
  } | null;
  onlyMine: { count: number; songs: ReportSong[] };
}

export interface YearReport {
  site: SiteReport;
  /** 封面墙用的视频 */
  wall: string[];
  people: Map<string, PersonReport>;
}

interface Session {
  roomId: string;
  startedAt: number;
  played: Song[];
  /** 含到结束也没唱到的歌 */
  requested: Song[];
}

/** 一个人在一场里的点歌情况。 */
interface Visit extends PersonSession {
  startedAt: number;
  isSession: boolean;
  total: number;
  firstSong: ReportSong | null;
  companions: string[];
  keys: Set<string>;
}

interface Person {
  names: Tally;
  songs: number;
  visits: Visit[];
  /** 歌曲键 → 点过的场数 */
  plays: Tally;
  /** 点了没唱到的次数 */
  unsung: Tally;
  artists: Map<string, Tally>;
  videos: Map<string, Tally>;
  companions: Tally;
}

const formatDate = (time: number) =>
  new Date(time + TIMEZONE_OFFSET).toISOString().slice(0, 10);

/** 昵称不分大小写和全半角。 */
export const normalizeName = (name: string) =>
  name.normalize("NFKC").trim().toLowerCase();

/** 总结在年底前发布，统计到 12 月 24 日 0 点为止，之后的歌不再计入。 */
export function getYearRange(year: number) {
  return {
    from: Date.UTC(year, 0, 1) - TIMEZONE_OFFSET,
    to: Date.UTC(year, 11, 24) - TIMEZONE_OFFSET,
  };
}

/** 日本时间 12 月 25 日 0 点开放。 */
export const getOpenTime = (year: number) => Date.UTC(year, 11, 25) - 9 * HOUR;

/** 同一房间号会反复用很多天，按点歌的间隔拆成一场一场。 */
function splitSessions(row: ArchiveRow, until: number): Session[] {
  // 旧数据没有点歌时间，按开房时间算
  const timeOf = (song: Song) => song.addedAt ?? row.createdAt;
  const isCounted = (song: Song) =>
    !JUNK_TITLE.test(song.title) && timeOf(song) < until;
  const { sung, singing, queued } = row.songLists;
  const played = [...sung, ...(singing ? [singing] : [])].filter(isCounted);
  const requested = [...played, ...queued.filter(isCounted)];

  const groups: { startedAt: number; songs: Set<Song> }[] = [];
  let last = -Infinity;
  for (const song of [...requested].sort((a, b) => timeOf(a) - timeOf(b))) {
    const time = timeOf(song);
    if (time - last > SESSION_GAP)
      groups.push({ startedAt: time, songs: new Set() });
    groups.at(-1)!.songs.add(song);
    last = time;
  }

  return groups.map(({ startedAt, songs }) => ({
    startedAt,
    roomId: row.roomId,
    played: played.filter((song) => songs.has(song)),
    requested: requested.filter((song) => songs.has(song)),
  }));
}

/** 出现次数过半才写歌手，否则宁可不写。 */
function majorityArtist(artists: Tally | undefined) {
  if (!artists) return "";
  const total = [...artists.values()].reduce((sum, n) => sum + n, 0);
  const named = new Map([...artists].filter(([artist]) => artist));
  const artist = mostCommon(named);
  if (!artist || named.get(artist)! / total < 0.5) return "";
  if (artist === "Poppin Party") return "Poppin'Party";
  return artist === "-=LOVE" ? "=LOVE" : artist;
}

/** 称号取超出各自门槛最多的一项。 */
function pickTag(values: {
  sessions: number;
  biggest: number;
  repeats: number;
  uniqueSongs: number;
  onlyMineRatio: number;
  companions: number;
}) {
  const { sessions, biggest, repeats, uniqueSongs, companions } = values;
  const rareRatio = uniqueSongs >= 15 ? values.onlyMineRatio : 0;
  const best = (
    [
      ["铁杆常客", sessions, 12, 25],
      ["麦霸", biggest, 25, 45],
      ["单曲循环", repeats, 4, 10],
      ["冷门挖掘机", rareRatio, 0.55, 0.85],
      ["社交达人", companions, 25, 70],
    ] as const
  )
    .map(([tag, value, low, high]) => ({
      tag,
      score: (value - low) / (high - low),
    }))
    .filter(({ score }) => score >= 0)
    .sort((a, b) => b.score - a.score)[0];
  return best?.tag ?? (sessions <= 1 ? "初次登台" : "常驻嘉宾");
}

export function buildYearReport(rows: ArchiveRow[], year: number): YearReport {
  const { from, to } = getYearRange(year);
  const sessions = rows
    .flatMap((row) => splitSessions(row, to))
    .filter(
      ({ requested, startedAt }) =>
        requested.length && startedAt >= from && startedAt < to,
    );
  const index = indexSongs(sessions.flatMap(({ requested }) => requested));

  const people = new Map<string, Person>();
  const sitePlays: Tally = new Map();
  const siteArtists = new Map<string, Tally>();
  const siteVideos = new Map<string, Tally>();
  const singers = new Map<string, Set<string>>();
  const addTo = (tallies: Map<string, Tally>, key: string, value: string) =>
    count(
      getOrCreate(tallies, key, () => new Map()),
      value,
    );

  for (const session of sessions) {
    const isSession = session.requested.length >= MIN_SESSION_SONGS;
    const date = formatDate(session.startedAt);
    const played = new Set(session.played);
    const counted = new Set<string>();
    const requests = new Map<string, Song[]>();
    for (const song of session.requested) {
      const key = index.keyOf(song);
      const name = normalizeName(song.addedBy || "");
      addTo(siteArtists, key, index.artistOf(song));
      if (name) getOrCreate(requests, name, () => []).push(song);
      if (!played.has(song)) continue;
      addTo(siteVideos, key, getBvid(song));
      // 同一个人在一场里重复点同一首，只算一次
      if (counted.has(name + "\0" + key)) continue;
      counted.add(name + "\0" + key);
      count(sitePlays, key);
      getOrCreate(singers, key, () => new Set()).add(name);
    }

    for (const [name, songs] of requests) {
      const person = getOrCreate(people, name, () => ({
        names: new Map(),
        songs: 0,
        visits: [],
        plays: new Map(),
        unsung: new Map(),
        artists: new Map(),
        videos: new Map(),
        companions: new Map(),
      }));
      const mine = songs.filter((song) => played.has(song));
      for (const song of songs)
        if (!played.has(song)) count(person.unsung, index.keyOf(song));
      const keys = new Set(mine.map(index.keyOf));
      const firstSong = mine.find((song) =>
        index.isRecognized(index.keyOf(song)),
      );
      const times = songs.flatMap((song) => song.addedAt || []);
      const startedAt = times.length ? Math.min(...times) : session.startedAt;
      const companions = [...requests.keys()].filter((other) => other !== name);

      for (const song of songs) count(person.names, song.addedBy!.trim());
      person.songs += mine.length;
      person.visits.push({
        startedAt,
        date: times.length ? formatDate(startedAt) : date,
        roomId: session.roomId,
        songs: mine.length,
        isSession,
        total: session.played.length,
        firstSong: firstSong
          ? {
              title: index.titleOf(index.keyOf(firstSong)),
              bvid: getBvid(firstSong),
            }
          : null,
        companions,
        keys,
      });
      if (isSession)
        for (const other of companions) count(person.companions, other);
      for (const key of keys) count(person.plays, key);
      for (const song of mine) {
        addTo(person.artists, index.keyOf(song), index.artistOf(song));
        addTo(person.videos, index.keyOf(song), getBvid(song));
      }
    }
  }

  const participants = [...people].filter(([, person]) => person.songs > 0);
  const songCounts = participants.map(([, person]) => person.songs);
  const nameOf = (key: string) => mostCommon(people.get(key)!.names);

  const buildPerson = (key: string, person: Person): PersonReport => {
    const visits = person.visits.sort((a, b) => a.startedAt - b.startedAt);
    const attended = visits.filter(({ isSession }) => isSession);
    const toSong = (song: string): ReportSong => ({
      title: index.titleOf(song),
      bvid: mostCommon(person.videos.get(song)),
    });
    const recognized = [...person.plays].filter(([song]) =>
      index.isRecognized(song),
    );
    const most = Math.max(...recognized.map(([, plays]) => plays));
    const unsungOf = (song: string) => person.unsung.get(song) ?? 0;
    // 场数相同时看全站；并列争年度歌曲的，先看自己点了没唱到的次数
    const ranked = recognized.sort(
      ([a, m], [b, n]) =>
        n - m ||
        (n === most && n >= YEAR_SONG_MIN_SESSIONS
          ? unsungOf(b) - unsungOf(a)
          : 0) ||
        sitePlays.get(b)! - sitePlays.get(a)!,
    );
    const top = ranked.slice(0, TOP_SONGS).map(([song, plays]) => ({
      ...toSong(song),
      artist: majorityArtist(person.artists.get(song)),
      count: plays,
    }));
    const onlyMine = ranked
      .map(([song]) => song)
      .filter((song) => singers.get(song)!.size === 1);

    const [biggest] = attended
      .filter(({ songs }) => songs > 0)
      .sort((a, b) => b.songs - a.songs || b.total - a.total);

    const [partnerKey, partnerSessions] = [...person.companions]
      .filter(([other]) => !SHARED_NICKNAME.test(other))
      .sort(
        ([a, m], [b, n]) =>
          n - m || people.get(b)!.songs - people.get(a)!.songs,
      )[0] ?? ["", 0];
    let partner: PersonReport["partner"] = null;
    if (partnerSessions >= 2) {
      const theirs = people.get(partnerKey)!.plays;
      const shared = [...person.plays.keys()].filter((song) =>
        theirs.has(song),
      );
      const together = (song: string) =>
        person.plays.get(song)! + theirs.get(song)!;
      partner = {
        name: nameOf(partnerKey),
        sessions: partnerSessions,
        sharedCount: shared.length,
        shared: shared
          .filter(index.isRecognized)
          .sort((a, b) => together(b) - together(a))
          .slice(0, SHARED_SONGS_SHOWN)
          .map(toSong),
      };
    }

    let yearSong: PersonReport["yearSong"] = null;
    if (ranked[0]?.[1] >= YEAR_SONG_MIN_SESSIONS) {
      const [song] = ranked[0];
      const firstVisit = visits.find(({ keys }) => keys.has(song))!;
      const plays = sitePlays.get(song)!;
      yearSong = {
        firstDate: firstVisit.date,
        otherPeople: singers.get(song)!.size - 1,
        siteRank:
          [...sitePlays].filter(
            ([other, n]) => index.isRecognized(other) && n > plays,
          ).length + 1,
      };
    }

    const first = visits.find(({ songs }) => songs > 0)!;
    return {
      name: nameOf(key),
      songs: person.songs,
      uniqueSongs: person.plays.size,
      percentile: Math.floor(
        (songCounts.filter((n) => n < person.songs).length /
          songCounts.length) *
          100,
      ),
      tag: pickTag({
        sessions: attended.length,
        biggest: biggest?.songs ?? 0,
        repeats: ranked[0]?.[1] ?? 0,
        uniqueSongs: person.plays.size,
        onlyMineRatio: onlyMine.length / (ranked.length || 1),
        companions: person.companions.size,
      }),
      first: {
        date: first.date,
        roomId: first.roomId,
        song: first.firstSong,
      },
      sessions: attended.map(({ date, roomId, songs }) => ({
        date,
        roomId,
        songs,
      })),
      biggest: biggest
        ? {
            date: biggest.date,
            roomId: biggest.roomId,
            songs: biggest.songs,
            total: biggest.total,
            companions: biggest.companions
              .slice(0, COMPANIONS_SHOWN)
              .map(nameOf),
          }
        : null,
      partner,
      top,
      yearSong,
      onlyMine: {
        count: onlyMine.length,
        songs: onlyMine
          .map(toSong)
          .filter(
            ({ title }) =>
              title.length <= TITLE_MAX_LENGTH && !AWKWARD_TITLE.test(title),
          )
          .slice(0, ONLY_MINE_SHOWN),
      },
    };
  };

  const siteRanking = [...sitePlays]
    .filter(([song]) => index.isRecognized(song))
    .sort(([, m], [, n]) => n - m)
    .map(([song, plays]) => ({
      title: index.titleOf(song),
      artist: majorityArtist(siteArtists.get(song)),
      count: plays,
      bvid: mostCommon(siteVideos.get(song)),
    }));

  return {
    site: {
      songs: sessions.reduce((sum, { played }) => sum + played.length, 0),
      sessions: sessions.filter(
        ({ requested }) => requested.length >= MIN_SESSION_SONGS,
      ).length,
      people: participants.length,
      uniqueSongs: sitePlays.size,
      top: siteRanking.slice(0, TOP_SONGS),
    },
    wall: [...new Set(siteRanking.flatMap(({ bvid }) => bvid || []))].slice(
      0,
      WALL_COVERS,
    ),
    people: new Map(
      participants.map(([key, person]) => [key, buildPerson(key, person)]),
    ),
  };
}
