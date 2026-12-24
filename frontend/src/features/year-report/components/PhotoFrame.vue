<script setup lang="ts">
import type { ReportSong } from "../types";
import SongCover from "./SongCover.vue";

defineProps<{
  song: ReportSong;
  /** blurred 一直模糊；revealing 翻到这页时从模糊变清楚 */
  effect: "blurred" | "revealing";
}>();
</script>

<template>
  <div class="frame"><SongCover :class="effect" :song large /></div>
</template>

<style scoped>
.frame {
  container-type: inline-size;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  border: clamp(8px, 2.2vw, 14px) solid #fff;
  border-radius: 4px;
  background: #8a7f96;
}

.frame > .cover {
  height: 100%;
  aspect-ratio: auto;
}

/* 模糊时略微放大，边缘才不会透出底色 */
.blurred {
  filter: blur(6.5cqw);
  transform: scale(1.36);
}

@media (prefers-reduced-motion: no-preference) {
  .revealing {
    animation: clear 1.05s 0.25s cubic-bezier(0.35, 0, 0.45, 1) both;
  }
}

@keyframes clear {
  from {
    filter: blur(6.5cqw);
    transform: scale(1.36);
  }
  to {
    filter: blur(0);
    transform: none;
  }
}
</style>
