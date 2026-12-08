<script setup lang="ts">
import HistoryPageLayout from "@/pages/history/HistoryPageLayout.vue";
import ComfirmButton from "@/modals/components/ComfirmButton.vue";
import { onMounted, onUnmounted, ref } from "vue";
import {
  formatDate,
  readRoomHistory,
  type RoomHistoryEntry,
} from "@/features/room/roomHistory";

const rooms = ref<RoomHistoryEntry[]>([]);
const message = ref("");
function reload() {
  try {
    rooms.value = readRoomHistory();
    message.value = "";
  } catch {
    message.value = "无法读取历史房间，请检查浏览器本地存储。";
  }
}
onMounted(() => {
  reload();
  window.addEventListener("storage", reload);
});
onUnmounted(() => window.removeEventListener("storage", reload));
</script>

<template>
  <HistoryPageLayout back-to="/" back-label="返回主页" title="历史房间记录">
    <div class="mt-6 flex flex-wrap items-center justify-between gap-3">
      <p class="text-sm font-bold text-(--text-secondary)">
        已记录 {{ rooms.length }} 个房间
      </p>
      <RouterLink v-slot="{ href, navigate }" to="/history/transfer" custom>
        <ComfirmButton
          as="a"
          type="secondary"
          :href="href"
          class="inline-flex px-3 text-sm"
          @click="navigate"
        >
          导入 / 导出
        </ComfirmButton>
      </RouterLink>
    </div>
    <p
      v-if="message"
      role="status"
      class="mt-4 text-sm text-(--text-main) break-words"
    >
      {{ message }}
    </p>
    <p
      v-else-if="!rooms.length"
      class="py-12 text-center text-sm text-(--text-sub)"
    >
      暂无历史房间
    </p>
    <ul v-else class="mt-4 space-y-3">
      <li v-for="room in rooms" :key="room.uuid">
        <RouterLink
          :to="{ name: 'RoomArchive', params: { uuid: room.uuid } }"
          class="group flex items-center gap-3 p-4 rounded-xl border-2 border-(--border-subtle) bg-(--surface-card) hover:border-(--brand-color)/20 transition-colors"
        >
          <div class="min-w-0 flex-1">
            <p
              class="font-bold text-(--text-main) group-hover:text-(--brand-text) break-all"
            >
              房间 {{ room.roomId || "未知" }}
            </p>
            <p class="text-[11px] text-(--text-sub) break-all mt-1">
              {{ room.uuid }}
            </p>
            <p class="text-xs text-(--text-sub) mt-2">
              记录于 {{ formatDate(room.savedAt) }}
            </p>
          </div>
          <span
            aria-hidden="true"
            class="shrink-0 text-(--text-sub) group-hover:text-(--brand-text)"
            >→</span
          >
        </RouterLink>
      </li>
    </ul>
  </HistoryPageLayout>
</template>
