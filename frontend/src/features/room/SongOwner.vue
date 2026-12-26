<script setup lang="ts">
import { computed, inject } from "vue";
import { nicknameKey } from "@/features/room/useRoomSettings";
import { seasonalDecorations } from "@/features/seasonal/seasonalTheme";

const props = defineProps<{ name?: string }>();
const nickname = inject(nicknameKey);
const isOwn = computed(() => {
  const name = props.name?.trim();
  return !!name && name === nickname?.value.trim();
});
const avatar = computed(() =>
  props.name ? seasonalDecorations.value?.avatar?.(props.name) : undefined,
);
</script>

<template>
  <span :class="{ 'song-owner-own': isOwn }">
    <img v-if="avatar" :src="avatar" alt="" width="13" height="13" />
    {{ name || "SYSTEM" }}
  </span>
</template>

<style scoped>
/* 标签的常态样式由各列表给出，这里要压过它们 */
span.song-owner-own {
  background-color: var(--brand-solid);
  border-color: var(--brand-solid);
  color: var(--text-on-brand);
}
</style>
