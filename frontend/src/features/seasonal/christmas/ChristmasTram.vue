<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { Song } from "@/types/song";
import { avatar } from "./animals";
import TramCar from "./TramCar.vue";

const props = defineProps<{
  song: Song | null;
  queue: Song[];
  sungCount: number;
}>();

const passengers = computed(() =>
  [props.song, props.queue[0], props.queue[1]].map((song) =>
    song?.addedBy ? avatar(song.addedBy) : undefined,
  ),
);

// 按同步后的已唱数量判断方向，其他设备切歌也会触发动画。
const reverse = ref(false);
watch(
  [() => props.song?.id, () => props.sungCount],
  ([id, count], [lastId, lastCount]) => {
    if (id !== lastId) reverse.value = count < lastCount;
  },
);
</script>

<template>
  <div class="railway" :class="{ reverse }" aria-hidden="true">
    <Transition name="tram" mode="out-in">
      <TramCar v-if="song" :key="song.id" :passengers="passengers" />
    </Transition>
  </div>
</template>

<style scoped>
.railway {
  position: absolute;
  bottom: 100%;
  right: 6px;
  left: 74px;
  height: 46px;
  overflow: hidden;
  container-type: inline-size;
  background: url("./art/stop.svg") right bottom / auto 44px no-repeat;
  image-rendering: pixelated;
  pointer-events: none;
}

svg {
  --offset: 40px;
  --left: calc(var(--offset) - 100cqw);
  --right: calc(var(--offset) + 100%);
  position: absolute;
  bottom: 1px;
  right: var(--offset);
  width: min(116px, 55%);
  image-rendering: pixelated;
}

@media (prefers-reduced-motion: no-preference) {
  .tram-enter-active {
    transition: transform 700ms cubic-bezier(0.16, 0.55, 0.18, 1);
  }
  .tram-leave-active {
    transition: transform 490ms cubic-bezier(0.53, 0.02, 0.85, 0.59);
  }
  .tram-enter-from,
  .reverse .tram-leave-to {
    transform: translateX(var(--left));
  }
  .tram-leave-to,
  .reverse .tram-enter-from {
    transform: translateX(var(--right));
  }
}
</style>
