<script setup lang="ts">
import { computed, onMounted, ref, useId, useTemplateRef } from "vue";
import ReportPage from "../components/ReportPage.vue";
import SongCover from "../components/SongCover.vue";
import { createRandom, formatNumber } from "../format";
import { MARK_STAR } from "../mark";
import type { PersonReport } from "../types";

const props = defineProps<{ person: PersonReport }>();

const pattern = useId();

const MAX_ROWS = 4;
const MIN_CARD_WIDTH = 110;
const MAX_CARD_WIDTH = 340;

/**
 * 封面是横的，按可用区域挑列数和行数：先让歌尽量多，再让卡片尽量大。
 * 这里只需估算，卡片的准确大小由样式决定。
 */
function pickLayout(width: number, height: number, count: number) {
  const gap = 20;
  const titleHeight = 36;
  let best = { columns: 1, rows: 1 };
  let bestScore = 0;
  for (let rows = 1; rows <= MAX_ROWS; rows++)
    for (let columns = 1; columns <= count; columns++) {
      const rowHeight = (height + gap) / rows - gap;
      const cardWidth = Math.min(
        (width + gap) / columns - gap,
        (rowHeight - titleHeight) * 1.6,
        MAX_CARD_WIDTH,
      );
      const score = Math.min(count, rows * columns) ** 2 * cardWidth;
      if (cardWidth < MIN_CARD_WIDTH || score <= bestScore) continue;
      best = { columns, rows };
      bestScore = score;
    }
  return best;
}

const board = useTemplateRef<HTMLElement>("board");
const layout = ref({ columns: 1, rows: 1 });
onMounted(() => {
  const { clientWidth, clientHeight } = board.value!;
  const { length } = props.person.onlyMine.songs;
  layout.value = pickLayout(clientWidth, clientHeight, length);
});
const songs = computed(() =>
  props.person.onlyMine.songs.slice(
    0,
    layout.value.columns * layout.value.rows,
  ),
);
const tilts = computed(() => {
  const random = createRandom(props.person.songs + 3);
  return songs.value.map(() => `${(random() * 9 - 4.5).toFixed(1)}deg`);
});
</script>

<template>
  <ReportPage
    class="only-mine"
    skin="indigo"
    :lines="[
      `今年有 ${formatNumber(person.onlyMine.count)} 首歌`,
      '只有你一个人点过',
    ]"
    lines-on-top
  >
    <template #art>
      <svg class="stars" aria-hidden="true">
        <pattern
          :id="pattern"
          width="98"
          height="98"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-14)"
        >
          <path
            v-for="position in ['2.48 -103.57', '51.48 -54.57']"
            :key="position"
            :d="MARK_STAR"
            :transform="`translate(${position}) scale(1.75)`"
            fill="#0fb79c"
          />
        </pattern>
        <rect width="100%" height="100%" :fill="`url(#${pattern})`" />
      </svg>
    </template>
    <div ref="board" class="board">
      <div
        :class="['cards', { single: layout.columns === 1 }]"
        :style="{ '--columns': layout.columns, '--rows': layout.rows }"
      >
        <div
          v-for="(song, i) in songs"
          :key="song.title"
          class="card"
          :style="{ rotate: tilts[i], '--i': i }"
        >
          <SongCover :song />
          <p>{{ song.title }}</p>
        </div>
      </div>
    </div>
  </ReportPage>
</template>

<style scoped>
.only-mine {
  background: var(--mint);
}

.stars {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.board {
  container-type: size;
  flex: 1;
  min-height: 0;
  margin: clamp(16px, 3vh, 30px) 0 clamp(18px, 3vh, 34px);
}

/* 卡片按封面的横向比例定大小：既不超过列宽，也不超过每行分到的高度 */
.cards {
  --gap-x: clamp(12px, 3vw, 24px);
  --gap-y: clamp(12px, 2.2vh, 22px);
  --title-size: clamp(12.5px, 3.3vw, 17px);
  --title-height: calc(var(--title-size) * 2.1);
  --frame: 6px;
  --width-by-column: calc(
    (100cqw - (var(--columns) - 1) * var(--gap-x)) / var(--columns)
  );
  --height-by-row: calc(
    (100cqh - (var(--rows) - 1) * var(--gap-y)) / var(--rows)
  );
  --width-by-row: calc(
    (var(--height-by-row) - var(--title-height) - var(--frame)) * 1.6 + 2 *
      var(--frame)
  );
  --card-width: min(
    var(--width-by-column),
    var(--width-by-row),
    v-bind("`${MAX_CARD_WIDTH}px`")
  );
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-content: center;
  gap: var(--gap-y) var(--gap-x);
  width: calc(
    var(--columns) * var(--card-width) + (var(--columns) - 1) * var(--gap-x) +
      1px
  );
  height: 100%;
  margin-inline: auto;
}

.card {
  width: var(--card-width);
  padding: var(--frame) var(--frame) 0;
  border-radius: 4px;
  background: #fff;
  color: var(--ink);
  box-shadow: 0 5px 0 rgb(3 84 72 / 36%);
}

.card p {
  font-size: var(--title-size);
  line-height: var(--title-height);
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 手机上只有一列时左右错开 */
.single {
  width: 100%;
}

.single .card:nth-child(odd):not(:last-child:first-child) {
  margin-right: auto;
}

.single .card:nth-child(even) {
  margin-left: auto;
}

@media (prefers-reduced-motion: no-preference) {
  .card {
    animation: slap 0.34s calc(0.25s + var(--i) * 75ms)
      cubic-bezier(0.2, 1.3, 0.4, 1) both;
  }
}

@keyframes slap {
  from {
    opacity: 0;
    transform: scale(1.8) rotate(-14deg);
  }
}
</style>
