<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import { createHalftoneBackground } from "../canvas/halftone";
import PhotoFrame from "../components/PhotoFrame.vue";
import ReportPage from "../components/ReportPage.vue";
import SongCover from "../components/SongCover.vue";
import StarBurst from "../components/StarBurst.vue";
import { formatDay, textWidth } from "../format";
import { softShadow } from "../lettering";
import { isWideScreen, prefersReducedMotion, tween } from "../motion";
import type { PersonReport } from "../types";
import { REPORT_YEAR } from "../yearReportApi";

const props = defineProps<{
  person: PersonReport;
  yearSong: NonNullable<PersonReport["yearSong"]>;
}>();

const song = computed(() => props.person.top[0]);
const others = computed(() =>
  props.person.top.slice(1).filter(({ count }) => count > 1),
);
const popularity = computed(() => {
  const { siteRank, otherPeople } = props.yearSong;
  if (siteRank === 1) return "也是今年大家点得最多的歌";
  return otherPeople ? `还有 ${otherPeople} 个人也点过` : "今年只有你点过";
});
const lines = computed(() => [
  `${formatDay(props.yearSong.firstDate)}，你今年第一次点它`,
  `这一年一共点了 ${song.value.count} 场`,
]);
const titleSize = computed(() => {
  const [limit, share] = isWideScreen() ? [4.6, 78] : [11.5, 150];
  const size = Math.min(limit, share / textWidth(song.value.title));
  return `clamp(24px, ${size.toFixed(1)}vw, 84px)`;
});

const canvas = useTemplateRef<HTMLCanvasElement>("canvas");
const picture = useTemplateRef<HTMLElement>("picture");
const pictureWidth = ref<string>();
let background: ReturnType<typeof createHalftoneBackground> | undefined;

async function prepare() {
  background = createHalftoneBackground(
    canvas.value!,
    song.value.cover,
    song.value.title,
  );
  fitPicture();
  if (prefersReducedMotion()) (await background)(1);
}

/** 歌名占两行时，封面缩小一点，把位置让给下面的字。 */
function fitPicture() {
  if (isWideScreen()) return;
  const stage = picture.value!.parentElement!;
  const first = stage.firstElementChild as HTMLElement;
  const last = stage.lastElementChild as HTMLElement;
  const content = last.offsetTop + last.offsetHeight - first.offsetTop;
  const overflow = content + 8 - stage.clientHeight;
  if (overflow > 0)
    pictureWidth.value = `${Math.max(150, picture.value!.offsetWidth - overflow * 1.62)}px`;
}

function play() {
  // 封面变清楚之后，背景网点再铺开
  setTimeout(async () => {
    const draw = await background;
    if (draw) tween(1100, draw);
  }, 1300);
}
</script>

<template>
  <ReportPage
    class="year-song"
    skin="blue"
    :lines
    :lines-delay="2"
    @prepare="prepare"
    @play="play"
  >
    <template #art><canvas ref="canvas"></canvas></template>
    <p class="heading" :style="{ textShadow: softShadow }">
      你的 {{ REPORT_YEAR }} 年度歌曲
    </p>
    <div ref="picture" class="picture" :style="{ width: pictureWidth }">
      <PhotoFrame class="frame" :song effect="revealing" />
      <StarBurst class="count" :value="song.count" unit="场" />
    </div>
    <h2 :style="{ fontSize: titleSize }">{{ song.title }}</h2>
    <p v-if="song.artist" class="note" :style="{ textShadow: softShadow }">
      {{ song.artist }}
    </p>
    <p class="note" :style="{ textShadow: softShadow }">{{ popularity }}</p>
    <div v-if="others.length" class="others">
      <div
        v-for="(other, i) in others"
        :key="other.title"
        :style="{ textShadow: softShadow, '--i': i }"
      >
        <SongCover class="photo" :song="other" />
        <p>{{ other.title }}</p>
        {{ other.count }} 场
      </div>
    </div>
  </ReportPage>
</template>

<style scoped>
.year-song {
  --burst-delay: 1.85s;
  background: var(--pink);
}

canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.heading {
  margin-bottom: clamp(26px, 5.4vh, 54px);
  font-size: clamp(23px, 6.9vw, 34px);
  line-height: normal;
  text-align: center;
}

.picture {
  position: relative;
  width: min(94%, 560px, 62vh);
  margin-inline: auto;
  rotate: -3deg;
}

.frame {
  box-shadow: 0 12px 0 rgb(109 6 54 / 45%);
}

.count {
  right: -6%;
  top: -13%;
  width: clamp(96px, 26vw, 160px);
  rotate: 12deg;
  font-size: clamp(36px, 10vw, 62px);
}

h2 {
  margin-top: clamp(18px, 3.4vh, 34px);
  font-weight: 900;
  line-height: 1.14;
  text-align: center;
  text-shadow: var(--outline);
  text-wrap: balance;
  overflow-wrap: anywhere;
}

.note {
  margin-top: 6px;
  font-size: clamp(16px, 4.3vw, 22px);
  line-height: normal;
  text-align: center;
}

.others {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  width: min(100%, 620px);
  margin: clamp(16px, 3vh, 30px) auto 0;
}

.others div {
  min-width: 0;
  font-size: clamp(12.5px, 3.3vw, 16px);
  line-height: 1.3;
  text-align: center;
}

.others .photo {
  margin-bottom: 6px;
  border: 4px solid #fff;
  border-radius: 3px;
}

.others p {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-height: 700px) {
  .picture {
    width: min(66%, 46vh);
  }
}

@media (min-width: 800px) {
  .year-song :deep(.stage) {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-rows: repeat(5, auto);
    align-content: center;
    column-gap: 60px;
  }

  .year-song :deep(.stage) > * {
    grid-column: 2;
  }

  .year-song :deep(.stage) > .picture {
    grid-column: 1;
    grid-row: 1/6;
    align-self: center;
    width: min(100%, 64vh);
  }

  .heading {
    margin-bottom: 12px;
  }

  .heading,
  h2,
  .note {
    text-align: left;
  }

  h2 {
    margin-top: 0;
  }

  .others {
    margin-inline: 0;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .picture {
    animation: punch 0.5s 1.3s cubic-bezier(0.2, 1.3, 0.4, 1);
  }

  h2 {
    animation: year-pop 0.45s 1.5s cubic-bezier(0.2, 1.6, 0.4, 1) both;
  }

  .note {
    animation: year-rise 0.35s 1.75s both;
  }

  .others div {
    animation: year-rise 0.4s calc(2.1s + var(--i) * 70ms) both;
  }
}

@keyframes punch {
  0% {
    transform: none;
  }
  30% {
    transform: scale(1.16) rotate(3deg);
  }
  100% {
    transform: none;
  }
}
</style>
