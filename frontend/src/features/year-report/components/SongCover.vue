<script setup lang="ts">
import { ref } from "vue";
import { coverUrl, tileColor } from "../covers";
import { initialOf } from "../format";
import type { ReportSong } from "../types";
import KaraliveMark from "./KaraliveMark.vue";

defineProps<{ song: ReportSong; large?: boolean }>();
const failed = ref(false);
</script>

<template>
  <!-- 不带来源才不会被防盗链拦；与画布共用同一份跨域缓存 -->
  <img
    v-if="song.cover && !failed"
    class="cover"
    crossorigin="anonymous"
    referrerpolicy="no-referrer"
    decoding="async"
    :src="coverUrl(song.cover, large)"
    alt=""
    @error="failed = true"
  />
  <div
    v-else
    class="cover tile"
    :style="{ background: tileColor(song.title) }"
    aria-hidden="true"
  >
    <KaraliveMark class="mark" />
    <b>{{ initialOf(song.title) }}</b>
  </div>
</template>

<style scoped>
.cover {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
  background: #3b1470;
}

.tile {
  container-type: size;
  position: relative;
  display: grid;
  place-items: center;
  overflow: hidden;
  color: #fff;
}

.tile b {
  position: relative;
  font-size: min(46cqw, 76cqh);
  line-height: 1;
}

.mark {
  position: absolute;
  height: 170%;
  right: -8%;
  top: -30%;
  fill: #fff;
  opacity: 0.28;
}
</style>
