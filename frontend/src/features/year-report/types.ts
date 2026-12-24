export interface ReportSong {
  title: string;
  /** B 站封面原图地址，查不到时为空 */
  cover: string;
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
  wall: string[];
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
  top: RankedSong[];
  yearSong: {
    firstDate: string;
    otherPeople: number;
    siteRank: number;
  } | null;
  onlyMine: { count: number; songs: ReportSong[] };
}
