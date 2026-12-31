import axios from "axios";
import type { AtlasLibrary } from "@/atlasCatalog";

type AtlasDelta = {
  mode: "delta";
  epoch: string;
  version: string;
  uploadersUpdatedAt: string | null;
  upsertedSongs: AtlasLibrary["songs"];
  removedSongIds: string[];
  upsertedVideos: AtlasLibrary["videos"];
  removedVideoIds: string[];
  categories: AtlasLibrary["categories"] | null;
  artists: AtlasLibrary["artists"] | null;
  uploaders: AtlasLibrary["uploaders"];
};

function mergeRows<T extends { id: string }>(
  base: T[],
  changes: T[],
  removed: string[],
) {
  if (!changes.length && !removed.length) return base;
  const byId = new Map(base.map((item) => [item.id, item]));
  for (const id of removed) byId.delete(id);
  for (const row of changes) byId.set(row.id, row);
  return [...byId.values()];
}

function applyDelta(base: AtlasLibrary, delta: AtlasDelta): AtlasLibrary {
  if (
    delta.mode !== "delta" ||
    delta.epoch !== base.epoch ||
    typeof delta.version !== "string" ||
    BigInt(delta.version) < BigInt(base.version) ||
    (delta.uploadersUpdatedAt !== null &&
      !Number.isFinite(Date.parse(delta.uploadersUpdatedAt)))
  )
    throw new Error("Atlas 增量游标无效");

  // UP 主改名不会改变曲库修订号，两个游标都没变才能跳过更新。
  if (
    delta.version === base.version &&
    delta.uploadersUpdatedAt === base.uploadersUpdatedAt
  )
    return base;
  const uploaders = new Map(
    base.uploaders.map((uploader) => [uploader.mid, uploader]),
  );
  for (const uploader of delta.uploaders) uploaders.set(uploader.mid, uploader);
  return {
    epoch: delta.epoch,
    version: delta.version,
    uploadersUpdatedAt: delta.uploadersUpdatedAt,
    songs: mergeRows(base.songs, delta.upsertedSongs, delta.removedSongIds),
    videos: mergeRows(base.videos, delta.upsertedVideos, delta.removedVideoIds),
    categories: delta.categories ?? base.categories,
    artists: delta.artists ?? base.artists,
    uploaders: [...uploaders.values()],
  };
}

export async function loadAtlasLibrary(
  baseURL: string,
  current?: AtlasLibrary,
) {
  const options = {
    baseURL,
    headers: { "Accept-Encoding": "gzip, br, deflate" },
    timeout: 60_000,
  };
  if (current?.epoch) {
    const { status, data } = await axios.get<AtlasDelta | { mode: "reset" }>(
      "/api/library/delta",
      {
        ...options,
        params: {
          since: current.version,
          epoch: current.epoch,
          uploadersSince: current.uploadersUpdatedAt ?? undefined,
        },
        validateStatus: (code) => code === 200 || code === 404,
      },
    );
    if (status === 200 && data?.mode === "delta") {
      try {
        return applyDelta(current, data);
      } catch {
        // 沿用旧游标会反复拿到同一份无效增量，改用完整快照恢复同步。
      }
    }
  }

  const { data } = await axios.get<AtlasLibrary>("/api/library", options);
  return data;
}
