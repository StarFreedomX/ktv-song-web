<script setup lang="ts">
import { computed } from "vue";
import type { Song } from "@/types/song";
import { avatar } from "./performers";
import YearSign from "./YearSign.vue";

const props = defineProps<{
  song: Song | null;
  queue: Song[];
  sungCount: number;
}>();

// 切歌时在唱信息先更新，待唱列表可能还在播放离场动画。
const performers = computed(() => {
  const next = props.queue
    .slice(0, 3)
    .filter((item) => item.id !== props.song?.id)
    .slice(0, 2);
  return props.song ? [props.song, ...next] : next;
});
</script>

<template>
  <div class="lineup" aria-hidden="true">
    <YearSign class="sign" />
    <div class="performers">
      <TransitionGroup name="handoff">
        <img
          v-for="(item, index) in performers"
          :key="item.id"
          :data-slot="song ? index : index + 1"
          :src="avatar(item.addedBy ?? '')"
          alt=""
        />
      </TransitionGroup>
      <template v-if="song">
        <img class="mic" src="./art/mic.svg" alt="" />
        <img :key="song.id" class="note" src="./art/note.svg" alt="" />
      </template>
    </div>
  </div>
</template>

<style scoped>
.lineup {
  position: absolute;
  bottom: 100%;
  right: 4px;
  left: 72px;
  height: 44px;
  display: flex;
  align-items: end;
  justify-content: end;
  gap: 8px;
  pointer-events: none;
  image-rendering: pixelated;
}
.sign {
  padding: 5px 6px;
  border: 2px solid #655990;
  border-bottom: 0;
  font-size: 12px;
  text-shadow: none;
  gap: 0.4em;
  background: #21193e;
}

.performers {
  position: relative;
  width: 159px;
  height: 42px;
  flex-shrink: 0;
  background: url("./art/speaker.svg") right bottom / 24px 41px no-repeat;
}
img {
  position: absolute;
  bottom: 0;
}
[data-slot="0"],
.mic {
  left: 6px;
  width: 30px;
}
[data-slot="1"],
[data-slot="2"] {
  width: 16%;
}
[data-slot="1"] {
  left: 42%;
}
[data-slot="2"] {
  left: 62%;
}
.note {
  left: 42px;
  bottom: 17px;
  width: 15px;
  filter: drop-shadow(1px 2px #4c3159);
}

@media (max-width: 384px) {
  .lineup {
    gap: 4px;
  }
  .sign {
    font-size: 11px;
    padding-inline: 3px;
  }
}
@media (max-width: 354px) {
  .sign {
    font-size: 9px;
    padding-inline: 1px;
  }
  .performers {
    width: 134px;
    background-size: 18px auto;
  }
  .note {
    left: 39px;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .handoff-move,
  .handoff-enter-active,
  .handoff-leave-active {
    transition:
      transform 420ms steps(7),
      opacity 420ms steps(7);
  }
  .handoff-enter-from {
    transform: translateX(18px);
    opacity: 0;
  }
  .handoff-leave-to {
    transform: translateY(-12px);
    opacity: 0;
  }
  .note {
    animation: bounce 800ms steps(2) infinite;
  }
}
@keyframes bounce {
  50% {
    transform: translateY(-6px);
  }
}
</style>
