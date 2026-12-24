import { computed, ref, watch, type Ref } from "vue";
import {
  getBilibiliVideoUrl,
  parseBilibiliVideo,
} from "@/features/bilibili/bilibiliLinks";
import type {
  BilibiliPartsResponse,
  BilibiliVideoPart,
} from "@/types/bilibili";
import type { Song, SongPatch } from "@/types/song";

interface SongPartsOptions {
  song: Readonly<Ref<Song | null>>;
  enabled: Readonly<Ref<boolean>>;
  editSong: (songId: Song["id"], patch: SongPatch) => Promise<boolean>;
}

/** 当前歌曲的分 P 列表与切换；切换只改歌曲链接，由投屏端随歌单同步换源。 */
export function useSongParts({ song, enabled, editSong }: SongPartsOptions) {
  const parts = ref<BilibiliVideoPart[]>([]);
  // 提交后、歌单同步回来前，先显示选中的分 P。
  const pendingPage = ref<number | null>(null);
  const video = computed(() => parseBilibiliVideo(song.value?.url ?? ""));
  const page = computed(() => pendingPage.value ?? video.value?.page ?? 1);
  let loadedBvid = "";

  watch(
    [() => video.value?.bvid, enabled],
    async ([bvid, active], _previous, onCleanup) => {
      if (bvid !== loadedBvid) {
        parts.value = [];
        loadedBvid = "";
      }
      if (!bvid || !active || loadedBvid) return;
      const controller = new AbortController();
      onCleanup(() => controller.abort());
      try {
        const response = await fetch(`/api/bilibiliParts?bvid=${bvid}`, {
          signal: controller.signal,
        });
        const data: BilibiliPartsResponse = await response.json();
        if (controller.signal.aborted) return;
        if (!data.success) throw new Error(data.msg);
        parts.value = data.parts;
        loadedBvid = bvid;
      } catch (error) {
        if (!controller.signal.aborted)
          console.error("获取分 P 列表失败:", error);
      }
    },
    { immediate: true },
  );

  watch([() => song.value?.id, () => song.value?.url], () => {
    pendingPage.value = null;
  });

  const selectPart = async (target: number) => {
    const current = song.value;
    if (!current || !video.value || target === page.value) return;
    pendingPage.value = target;
    const url = getBilibiliVideoUrl(video.value.bvid, target, "app");
    const saved = await editSong(current.id, { url });
    if (!saved && pendingPage.value === target) pendingPage.value = null;
  };

  return { parts, page, selectPart };
}
