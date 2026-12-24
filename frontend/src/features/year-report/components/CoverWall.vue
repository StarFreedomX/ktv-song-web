<script setup lang="ts">
import { onMounted, useTemplateRef, watch } from "vue";
import { createCoverWall, type WallTile } from "../canvas/coverWall";

const props = defineProps<{ tiles: WallTile[]; light: string; dark: string }>();
const emit = defineEmits<{ ready: [rows: HTMLCanvasElement[]] }>();
const rows = useTemplateRef<HTMLElement>("rows");

onMounted(() =>
  watch(
    () => props.tiles,
    async (tiles) => {
      const canvases = await createCoverWall(tiles, props.light, props.dark);
      if (tiles !== props.tiles || !rows.value) return;
      rows.value.replaceChildren(...canvases);
      emit("ready", canvases);
    },
    { immediate: true },
  ),
);
</script>

<template>
  <div ref="rows" class="wall"></div>
</template>

<style scoped>
.wall {
  position: absolute;
  inset: -22% -30%;
  transform: rotate(-14deg);
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
}

.wall :deep(canvas) {
  flex: none;
  align-self: flex-start;
  width: auto;
  max-width: none;
  height: clamp(104px, 15vh, 150px);
}

@media (prefers-reduced-motion: no-preference) {
  .wall :deep(canvas) {
    animation: slide var(--t) linear infinite var(--ambient);
  }

  .wall :deep(canvas:nth-child(even)) {
    animation-direction: reverse;
  }
}

@keyframes slide {
  to {
    transform: translateX(-50%);
  }
}
</style>
