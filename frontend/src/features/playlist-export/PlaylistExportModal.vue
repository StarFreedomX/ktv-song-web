<script setup lang="ts">
import { computed, inject, onUnmounted, ref, shallowRef, watch } from "vue";
import { X } from "@lucide/vue";
import BaseModal from "@/modals/components/BaseModal.vue";
import ComfirmButton from "@/modals/components/ComfirmButton.vue";
import {
  nicknameKey,
  readStoredSettings,
} from "@/features/room/useRoomSettings";
import { isDarkTheme } from "@/theme";
import {
  playlistCsv,
  snapshotPlaylist,
  type PlaylistSnapshot,
  type PlaylistSource,
} from "./playlistExport";
import { layoutPlaylist } from "./playlistImage";

const open = defineModel<boolean>({ required: true });
const props = defineProps<PlaylistSource>();
const nickname = inject(nicknameKey, null);
const playlist = shallowRef<PlaylistSnapshot>();
const onlyMine = ref(false);
const mySongCount = computed(
  () => playlist.value?.rows.filter((row) => row.isMine).length ?? 0,
);
const layout = shallowRef<Awaited<ReturnType<typeof layoutPlaylist>>>();
const retry = ref(0);
let drawing: Promise<Blob> | undefined;
const page = ref(0);
const pageCount = computed(() => layout.value?.pageCount ?? 1);
const dark = ref(false);
const preview = ref<HTMLElement>();
const imageUrl = ref("");
const busy = ref(false);
const failed = ref(false);
const themes = [
  { label: "浅", dark: false },
  { label: "深", dark: true },
];

function clearImage() {
  if (imageUrl.value) URL.revokeObjectURL(imageUrl.value);
  imageUrl.value = "";
}

watch(open, (visible) => {
  if (visible) {
    playlist.value = snapshotPlaylist(
      props,
      nickname?.value ?? readStoredSettings().nickname,
    );
    dark.value = isDarkTheme();
    onlyMine.value = mySongCount.value > 0;
  } else {
    busy.value = false;
    playlist.value = undefined;
  }
});
watch([playlist, onlyMine], () => {
  clearImage();
  page.value = 0;
  if (preview.value) preview.value.scrollTop = 0;
  layout.value = undefined;
});
onUnmounted(clearImage);

watch(
  [playlist, onlyMine, page, dark, retry],
  async ([list, mine, index, isDark], [, , previous], onCleanup) => {
    if (!list) return;
    busy.value = true;
    failed.value = false;
    const controller = new AbortController();
    const { signal } = controller;
    let job: Promise<Blob> | undefined;
    let pendingUrl = "";
    onCleanup(() => {
      controller.abort();
      if (pendingUrl) URL.revokeObjectURL(pendingUrl);
    });
    try {
      if (!layout.value) {
        const poster = await layoutPlaylist(list, mine, signal);
        if (signal.aborted) return;
        layout.value = poster;
      }
      // toBlob 无法中断。只等当前画布释放，期间的多次切换只绘制最后一次。
      if (drawing) {
        await drawing.catch(() => {});
        if (signal.aborted) return;
      }
      job = layout.value.render(index, isDark, signal);
      drawing = job;
      const blob = await job;
      if (signal.aborted) return;
      // 在旧图仍可见时解码新图，换色保持滚动位置，翻页才回到顶部。
      const image = new Image();
      pendingUrl = URL.createObjectURL(blob);
      image.src = pendingUrl;
      await image.decode();
      if (signal.aborted) return;
      const oldUrl = imageUrl.value;
      imageUrl.value = pendingUrl;
      pendingUrl = "";
      if (index !== previous && preview.value) preview.value.scrollTop = 0;
      if (oldUrl) URL.revokeObjectURL(oldUrl);
    } catch {
      if (!signal.aborted) {
        if (pendingUrl) URL.revokeObjectURL(pendingUrl);
        pendingUrl = "";
        clearImage();
        failed.value = true;
      }
    } finally {
      if (drawing === job) drawing = undefined;
      if (!signal.aborted) busy.value = false;
    }
  },
);

function download(url: string, fileName: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
}

function saveCsv() {
  if (!playlist.value) return;
  const url = URL.createObjectURL(playlistCsv(playlist.value));
  download(url, playlist.value.fileName + ".csv");
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function saveImage() {
  if (!playlist.value || busy.value || !imageUrl.value) return;
  const suffix = pageCount.value > 1 ? `-${page.value + 1}` : "";
  download(imageUrl.value, playlist.value.fileName + suffix + ".png");
}
</script>

<template>
  <BaseModal
    id="playlist-export-dialog"
    :open="open"
    label="导出歌单"
    @close="open = false"
  >
    <header class="flex shrink-0 items-center gap-2 pt-4 pb-3">
      <h2 class="mr-auto text-lg font-extrabold text-(--text-main)">
        导出歌单
      </h2>
      <div
        role="group"
        aria-label="图片配色"
        class="segmented-track bg-(--surface-track)"
      >
        <button
          v-for="theme in themes"
          :key="theme.label"
          type="button"
          class="h-7 w-10 rounded-lg text-sm font-bold text-(--text-secondary) aria-pressed:bg-(--surface-thumb) aria-pressed:text-(--brand-text) aria-pressed:shadow-sm"
          :aria-pressed="dark === theme.dark"
          @click="dark = theme.dark"
        >
          {{ theme.label }}
        </button>
      </div>
      <button
        type="button"
        class="icon-action-button size-9"
        aria-label="关闭导出歌单"
        @click="open = false"
      >
        <X :size="22" aria-hidden="true" />
      </button>
    </header>

    <label
      class="-mt-1.5 mb-1.5 flex min-h-9 shrink-0 cursor-pointer items-center gap-2 text-sm font-bold text-(--text-main) has-disabled:cursor-default has-disabled:opacity-50"
    >
      <input
        v-model="onlyMine"
        type="checkbox"
        class="size-4 cursor-inherit accent-(--brand-color)"
        :disabled="!mySongCount"
      />
      只看我点的（{{ mySongCount }} 首）
    </label>

    <section
      ref="preview"
      aria-label="歌单预览"
      :aria-busy="busy"
      tabindex="0"
      :style="{ aspectRatio: layout?.previewRatio ?? '1' }"
      class="relative min-h-0 w-full overflow-y-auto overscroll-contain rounded-xl bg-(--surface-sunken) ring-1 ring-(--border-base)"
    >
      <img
        v-if="imageUrl"
        :src="imageUrl"
        class="absolute inset-x-0 top-0 block w-full"
        :alt="`歌单共 ${onlyMine ? mySongCount : playlist?.rows.length} 首，第 ${page + 1} 页`"
      />
      <div
        v-else
        class="absolute inset-0 flex flex-col items-center justify-center gap-3 text-sm text-(--text-secondary)"
      >
        <template v-if="failed">
          <p role="alert">图片生成失败</p>
          <ComfirmButton type="secondary" class="px-4" @click="retry++"
            >重试</ComfirmButton
          >
        </template>
        <span v-else>正在生成图片…</span>
      </div>
    </section>

    <nav
      v-if="pageCount > 1"
      aria-label="歌单翻页"
      class="mt-2 flex shrink-0 items-center justify-between text-sm font-bold text-(--text-secondary)"
    >
      <button
        type="button"
        class="p-2 disabled:opacity-40"
        :disabled="busy || !page"
        @click="page--"
      >
        上一页
      </button>
      <span aria-live="polite" class="tabular-nums"
        >第 {{ page + 1 }} / {{ pageCount }} 页</span
      >
      <button
        type="button"
        class="p-2 disabled:opacity-40"
        :disabled="busy || page >= pageCount - 1"
        @click="page++"
      >
        下一页
      </button>
    </nav>
    <footer class="flex shrink-0 gap-3 pt-3 pb-5 text-sm">
      <ComfirmButton type="secondary" class="flex-1" @click="saveCsv"
        >导出 CSV</ComfirmButton
      >
      <ComfirmButton
        class="flex-[1.4]"
        :disabled="!imageUrl || busy"
        @click="saveImage"
      >
        {{
          pageCount > 1 ? `保存当前页 (${page + 1}/${pageCount})` : "保存图片"
        }}
      </ComfirmButton>
    </footer>
  </BaseModal>
</template>

<style scoped>
:global(#playlist-export-dialog:modal),
:global(#playlist-export-dialog::backdrop) {
  overflow: hidden;
  overscroll-behavior: contain;
}

:global(#playlist-export-dialog .modal-container) {
  display: flex;
  flex-direction: column;
  max-height: min(88dvh, 39rem);
  max-width: 27rem;
  padding: 0 1rem;
}
</style>
