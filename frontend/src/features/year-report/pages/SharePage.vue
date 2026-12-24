<script setup lang="ts">
import { ref } from "vue";
import ComfirmButton from "@/modals/components/ComfirmButton.vue";
import { createPoster } from "../canvas/poster";
import ReportPage from "../components/ReportPage.vue";
import type { PersonReport } from "../types";
import { REPORT_YEAR } from "../yearReportApi";

const props = defineProps<{ person: PersonReport }>();
defineEmits<{ restart: [] }>();

const poster = ref<string>();
const drawPoster = async () =>
  (poster.value = await createPoster(props.person));
</script>

<template>
  <ReportPage class="share" @prepare="drawPoster">
    <img
      v-if="poster"
      :src="poster"
      :alt="`${person.name} 的 ${REPORT_YEAR} 年度总结：${person.tag}，点了 ${person.songs} 首`"
    />
    <template #footer>
      <div class="actions">
        <ComfirmButton
          as="a"
          class="report-button"
          :href="poster"
          :download="`karalive-${REPORT_YEAR}-${person.name}.png`"
          >保存图片</ComfirmButton
        >
        <ComfirmButton
          type="secondary"
          native-type="button"
          class="report-button"
          @click="$emit('restart')"
        >
          换个昵称
        </ComfirmButton>
      </div>
    </template>
  </ReportPage>
</template>

<style scoped>
.share {
  --dot: radial-gradient(circle, #ffc4d8 0 5px, transparent 5.6px);
  --page-top: max(18px, env(safe-area-inset-top));
  --page-bottom: calc(22px + env(safe-area-inset-bottom));
  --gutter: 18px;
  gap: 18px;
  background: #ffe6ef;
}

.share :deep(.art) {
  background:
    var(--dot) 0 0 / 28px 28px,
    var(--dot) 14px 14px / 28px 28px;
}

.share :deep(.stage) {
  max-width: none;
}

img {
  flex: 1;
  width: 100%;
  min-height: 0;
  object-fit: contain;
  filter: drop-shadow(0 10px 0 rgb(196 18 79 / 22%));
}

.actions {
  position: relative;
  z-index: 2;
  display: flex;
  justify-content: center;
  gap: 12px;
}

.report-button:focus-visible {
  outline-color: var(--ink);
}
</style>
