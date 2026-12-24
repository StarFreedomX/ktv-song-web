<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import { createHalftoneBackground } from "../canvas/halftone";
import PhotoFrame from "../components/PhotoFrame.vue";
import ReportPage from "../components/ReportPage.vue";
import SongCover from "../components/SongCover.vue";
import StarBurst from "../components/StarBurst.vue";
import { formatDay, textWidth } from "../format";
import { prefersReducedMotion, tween } from "../motion";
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
  // 按相纸宽度排一到两行，左右各留一颗星的位置。
  const size = Math.min(11.2, 155 / textWidth(song.value.title));
  return `clamp(15px, ${size.toFixed(1)}cqw, 56px)`;
});

const title = useTemplateRef<HTMLElement>("title");
const canvas = useTemplateRef<HTMLCanvasElement>("canvas");
const hue = ref(218);
let background: ReturnType<typeof createHalftoneBackground> | undefined;

async function prepare() {
  // 英文歌名会按单词折行，字体加载完后再按实际行数调一次。
  const heading = title.value!;
  const style = getComputedStyle(heading);
  const base = parseFloat(style.fontSize);
  let size = base;
  while (
    size > 14 &&
    heading.offsetHeight > parseFloat(style.lineHeight) * 2 + 1
  ) {
    size = Math.max(14, size - 2);
    heading.style.fontSize = `${size / base}em`;
  }
  background = createHalftoneBackground(
    canvas.value!,
    song.value.cover,
    song.value.title,
  );
  const result = await background;
  hue.value = result.hue;
  if (prefersReducedMotion()) result.draw(1);
}

function play() {
  if (prefersReducedMotion()) return;
  // 封面变清楚之后，背景网点再铺开
  setTimeout(async () => {
    const result = await background;
    if (result) tween(1100, result.draw);
  }, 1300);
}
</script>

<template>
  <ReportPage
    class="year-song"
    :style="{ '--hue': hue }"
    skin="blue"
    :lines
    :lines-delay="2"
    @prepare="prepare"
    @play="play"
  >
    <template #art><canvas ref="canvas"></canvas></template>
    <p class="heading">你的 {{ REPORT_YEAR }} 年度歌曲</p>
    <div class="picture">
      <PhotoFrame :song effect="revealing" />
      <StarBurst class="count" :value="song.count" unit="场" />
      <div class="caption" :style="{ fontSize: titleSize }">
        <h2 ref="title">{{ song.title }}</h2>
        <p v-if="song.artist" class="artist">{{ song.artist }}</p>
      </div>
    </div>
    <p class="note">{{ popularity }}</p>
    <div v-if="others.length" class="others">
      <div
        v-for="(other, i) in others"
        :key="other.title"
        :style="{ '--i': i }"
      >
        <SongCover class="photo" :song="other" />
        <p>{{ other.title }}</p>
        <span>{{ other.count }} 场</span>
      </div>
    </div>
  </ReportPage>
</template>

<style scoped>
.year-song {
  --burst-delay: 1.85s;
  background: radial-gradient(
    ellipse 104% 66% at 50% 18%,
    hsl(var(--hue) 86% 57%),
    hsl(calc(var(--hue) + 8) 75% 40%) 55%,
    hsl(calc(var(--hue) + 22) 66% 14%)
  );
}

.year-song :deep(.lines) {
  font-size: clamp(18px, min(6.6vw, 6.6vh), 50px);
}
.year-song :deep(.lines .glow) {
  opacity: 0.2;
}

canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0.46;
  mask-image: linear-gradient(#000 4%, #0007 36%, transparent 70%);
}

.year-song :deep(.stage) {
  container-type: size;
  align-items: center;
  text-align: center;
}

.heading {
  margin-bottom: 7cqh;
  font-size: clamp(20px, min(6.9vw, 4.6cqh), 34px);
  line-height: 1.16;
  text-shadow: 0 2px 4px #13112b80;
}

.picture {
  position: relative;
  container-type: inline-size;
  width: min(96%, 50cqh, 480px);
  rotate: -3deg;
  border-radius: 5px;
  background: #fff;
  box-shadow:
    0 10px 0 #10104552,
    0 18px 42px #0805443d;
}

.count {
  right: -4%;
  top: -9%;
  width: 28%;
  rotate: 12deg;
  font-size: 11.5cqw;
}

.caption {
  position: relative;
  padding: 1cqw 8cqw 6cqw;
}

.caption::before,
.caption::after {
  content: "";
  position: absolute;
  top: 40%;
  width: 3cqw;
  aspect-ratio: 0.73;
  background: #ffca1c;
  clip-path: polygon(
    50% 0%,
    63% 39%,
    100% 50%,
    63% 60%,
    50% 100%,
    37% 60%,
    0 50%,
    37% 39%
  );
}
.caption::before {
  left: 3.5cqw;
}
.caption::after {
  right: 3.5cqw;
}

h2 {
  font-size: 1em;
  color: #151241;
  font-weight: 900;
  letter-spacing: -0.025em;
  line-height: 1.14;
  text-wrap: balance;
  overflow-wrap: anywhere;
}

.artist {
  margin-top: 1.5cqw;
  color: hsl(var(--hue) 70% 36%);
  font-size: clamp(13px, 5cqw, 22px);
  font-weight: 800;
  line-height: 1.2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.note {
  margin-top: 4.5cqh;
  font-size: clamp(14px, 4.15vw, 21px);
  line-height: 1.2;
  font-weight: 600;
  color: #fff;
  text-shadow: 0 1px 4px #13112b80;
}

.others {
  display: flex;
  justify-content: center;
  gap: 10px;
  width: min(100%, 72cqh, 550px);
  margin-top: 3.4cqh;
}

.others div {
  display: flex;
  flex-direction: column;
  width: calc((100% - 30px) / 4);
  font-size: clamp(13px, min(3.3vw, 2.25cqh), 16px);
  line-height: 1.18;
  font-weight: 700;
  text-align: center;
}

.others .photo {
  margin-bottom: 7px;
  border-radius: 4px;
  box-shadow: 0 0 0 1px #ffffff60;
}

.others p {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  overflow-wrap: anywhere;
  padding-bottom: 0.1em;
}

.others span {
  margin-top: auto;
  padding-top: 3px;
  color: #ffffffcf;
  font-weight: 600;
}

@media (max-height: 700px) {
  .picture {
    width: min(90%, 49cqh);
  }
  .count {
    top: -5%;
  }
  .others {
    margin-top: 2.6cqh;
  }
}

@media (min-width: 800px), (min-aspect-ratio: 6/5) {
  .year-song :deep(.stage) {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-rows: repeat(3, auto);
    align-content: center;
    column-gap: 6%;
    text-align: left;
  }

  .picture {
    grid-column: 1;
    grid-row: 1/4;
    width: min(98%, 83cqh);
    margin-inline: auto;
    text-align: center;
  }

  .heading {
    margin-bottom: 0;
    font-size: clamp(19px, min(3.7vw, 10cqh), 52px);
  }
  .note {
    margin-top: 16px;
  }
  .others {
    width: min(100%, 140cqh);
    margin-top: clamp(10px, 5cqh, 46px);
    justify-content: flex-start;
  }
}

@media (max-height: 600px) {
  .others p {
    -webkit-line-clamp: 1;
  }
}
@media (max-height: 500px) {
  .picture {
    width: min(96%, 77cqh);
  }

  .year-song {
    --page-top: max(20px, env(safe-area-inset-top));
  }
  .note {
    font-size: 14px;
    margin-top: 8px;
  }
  .others {
    gap: 6px;
  }
  .others .photo {
    margin-bottom: 4px;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .picture {
    animation: punch 0.5s 1.3s cubic-bezier(0.2, 1.3, 0.4, 1);
  }

  .caption {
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
  30% {
    transform: scale(1.06) rotate(3deg);
  }
}
</style>
