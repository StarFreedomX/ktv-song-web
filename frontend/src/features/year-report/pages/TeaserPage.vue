<script setup lang="ts">
import { computed } from "vue";
import CoverWall from "../components/CoverWall.vue";
import PhotoFrame from "../components/PhotoFrame.vue";
import ReportPage from "../components/ReportPage.vue";
import type { PersonReport, ReportSong } from "../types";
import { useDeck } from "../useDeck";

const props = defineProps<{ person: PersonReport }>();
const { fontsReady } = useDeck();

const song = computed(() => props.person.top[0]);
/** 背景用自己点过的其他歌，不提前露出答案；没有别的歌时只画它的首字。 */
const tiles = computed<ReportSong[]>(() => {
  const { top, onlyMine, partner, first } = props.person;
  const seen = new Set([song.value.title, song.value.cover]);
  const others = [
    ...top.slice(1),
    ...onlyMine.songs,
    ...(partner?.shared ?? []),
    ...(first.song ? [first.song] : []),
  ].filter(({ title, cover }) => {
    if (seen.has(title) || (cover && seen.has(cover))) return false;
    seen.add(title).add(cover);
    return true;
  });
  return others.length ? others : [{ title: song.value.title, cover: "" }];
});
</script>

<template>
  <ReportPage
    class="teaser"
    skin="pink"
    :lines="[`今年你点过 ${person.uniqueSongs} 首不同的歌`, '你的年度歌曲是……']"
    next-label="揭晓年度歌曲"
  >
    <template #art>
      <CoverWall
        v-if="fontsReady"
        class="covers"
        :tiles
        light="#b9a0ff"
        dark="#2c0d8c"
      />
    </template>
    <div class="picture">
      <PhotoFrame class="frame" :song effect="blurred" />
    </div>
  </ReportPage>
</template>

<style scoped>
.teaser {
  --page-bottom: calc(96px + env(safe-area-inset-bottom));
  background: #4a1fc4;
}

.covers {
  opacity: 0.62;
}

.teaser :deep(.art)::after {
  content: "";
  position: absolute;
  inset: 0;
  background: radial-gradient(
    circle at 50% 44%,
    rgb(40 10 120 / 0%) 20%,
    rgb(40 10 120 / 72%) 90%
  );
}

.teaser :deep(.stage) {
  align-items: center;
}

.picture {
  width: min(88%, 600px, 66vh);
  rotate: 3deg;
}

.frame {
  box-shadow: 0 14px 0 rgb(26 6 84 / 50%);
}

@media (prefers-reduced-motion: no-preference) {
  .picture {
    animation: year-bob 2.4s ease-in-out infinite alternate var(--ambient);
  }
}
</style>
