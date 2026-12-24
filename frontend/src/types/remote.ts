export interface RemoteQuality {
  qn: number;
  format?: string;
  label: string;
  now?: boolean;
}

/**
 * 每项能力分三种情况：
 * - true：支持，显示控件。
 * - false：当前连接方式和配置支持，但当前歌曲不支持，控件置灰。
 * - 缺失：当前设备、连接方式或配置不支持，或执行端版本过旧，不显示控件。
 */
export interface RemoteCapabilities {
  absoluteVolume?: boolean;
  seek?: boolean;
  quality?: boolean;
  audioDelay?: boolean;
  danmaku?: boolean;
}

export interface RemotePlaybackSnapshot {
  seq: number;
  receivedAt: number;
  position: number | null;
  duration: number | null;
  volume: number | null;
  isPlaying: boolean;
  /** 声音偏移（毫秒），正数延后。 */
  audioDelay: number | null;
  danmaku: boolean | null;
  qualities: RemoteQuality[];
  capabilities: RemoteCapabilities;
}

export type RemoteNotice =
  | { type: "remote:apps" }
  | { type: "remote:state"; appId: string; playback: RemotePlaybackSnapshot };

export interface RemoteAppState {
  appId: string;
  sessionId: string;
  name: string;
  target: {
    name: string;
    mode: "dlna" | "bilibili" | "local";
  };
  playback: RemotePlaybackSnapshot | null;
}

export type RemoteAppOption = RemoteAppState & { id: string };

export type RemoteCommand =
  | { command: "play" | "pause" | "recast"; payload?: never }
  | { command: "seek"; payload: { seconds: number } }
  | { command: "setVolume"; payload: { volume: number } }
  | { command: "changeVolume"; payload: { increase: boolean } }
  | { command: "setAudioDelay"; payload: { milliseconds: number } }
  | { command: "setDanmaku"; payload: { enabled: boolean } }
  | { command: "setQuality"; payload: { qn: number; format?: string } };

export interface RemoteQualityGroup {
  format: string;
  label: string;
  options: (Pick<RemoteQuality, "qn" | "format" | "label"> & {
    value: string;
  })[];
}

export interface RemoteSong {
  id: string;
  title: string;
}
