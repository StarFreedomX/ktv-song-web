<script setup lang="ts">
import { computed } from "vue";
import KaraliveMark from "../components/KaraliveMark.vue";
import ReportPage from "../components/ReportPage.vue";
import SongCover from "../components/SongCover.vue";
import { createRandom, formatDay, hash } from "../format";
import type { PersonReport } from "../types";

const props = defineProps<{ person: PersonReport }>();

const first = computed(() => props.person.first);
const date = computed(() => {
  const [, month, day] = first.value.date.split("-");
  return { month: +month, day: +day };
});
const lines = computed(() => {
  const { date, song } = first.value;
  return [
    `${formatDay(date)}，你今年第一次来`,
    song ? "这是你点的第一首歌" : "点了今年的第一首歌",
  ];
});
const bars = computed(() => {
  const { roomId, date } = first.value;
  const random = createRandom(hash(roomId + date));
  const step = () => 1 + ((random() * 4) | 0);
  const result: { x: number; width: number }[] = [];
  for (let x = 0; x < 298;) {
    const width = step();
    result.push({ x, width });
    x += width + step();
  }
  return result;
});
</script>

<template>
  <ReportPage class="first-visit" skin="pink" :lines>
    <template #art><div class="rays"></div></template>
    <div class="ticket">
      <div class="head">
        <span>{{ person.name }}</span><KaraliveMark />
      </div>
      <div class="date">
        {{ date.month }}<small>月</small>{{ date.day }}<small>日</small>
      </div>
      <div class="room">
        <span>房间号</span>
        <b
          :style="{
            fontSize: `${Math.min(27, 240 / first.roomId.length).toFixed(0)}px`,
          }"
          >{{ first.roomId }}</b
        >
      </div>
      <hr />
      <template v-if="first.song">
        <SongCover class="photo" :song="first.song" />
        <p>{{ first.song.title }}</p>
        <hr />
      </template>
      <svg
        class="barcode"
        viewBox="0 0 300 50"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <rect
          v-for="bar in bars"
          :key="bar.x"
          :x="bar.x"
          :width="bar.width"
          height="50"
          fill="#1c0a2b"
        />
      </svg>
    </div>
    <template #front><div class="slot"></div></template>
  </ReportPage>
</template>

<style scoped>
.first-visit {
  --cover-height: 26vh;
  --next-color: #e8004f;
  background: var(--yellow);
}

.rays {
  position: absolute;
  left: 50%;
  top: 38%;
  width: 240vmax;
  height: 240vmax;
  translate: -50% -50%;
  background: repeating-conic-gradient(
    #ffd000 0 7.5deg,
    transparent 7.5deg 15deg
  );
}

/* 出票口，小票从里面打出来 */
.slot {
  position: absolute;
  z-index: 3;
  top: 0;
  left: 50%;
  translate: -50% 0;
  width: min(92%, 470px);
  height: clamp(22px, 4.4vh, 38px);
  border-radius: 0 0 16px 16px;
  background: var(--ink);
}

.slot::after {
  content: "";
  position: absolute;
  inset: auto 5% 7px;
  height: 7px;
  border-radius: 4px;
  background: #000;
}

.first-visit :deep(.stage) {
  justify-content: flex-start;
  margin-top: calc(var(--page-top) * -1 + clamp(12px, 2.6vh, 24px));
  filter: drop-shadow(0 10px 0 rgb(150 95 0 / 30%));
}

.ticket {
  --teeth: conic-gradient(
      from -45deg at bottom,
      #0000,
      #000 1deg 89deg,
      #0000 90deg
    )
    50% / 20px 100%;
  position: relative;
  width: min(100%, 400px, 56vh);
  margin-inline: auto;
  padding: clamp(28px, 5vh, 46px) 22px 34px;
  background: #fff;
  color: var(--ink);
  -webkit-mask: var(--teeth);
  mask: var(--teeth);
}

.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 17px;
}

.head svg {
  height: 34px;
  fill: var(--pink);
}

hr {
  height: 0;
  margin: 14px 0;
  border: 0;
  border-top: 3px dashed #d9c8d6;
}

.date {
  margin-top: 8px;
  color: var(--pink);
  font-family: var(--num);
  font-weight: 400;
  font-size: min(20vw, 11vh, 92px);
  line-height: 1;
  letter-spacing: -0.03em;
  white-space: nowrap;
}

.date small {
  margin: 0 0.12em 0 0.08em;
  color: var(--ink);
  font-family: var(--sans);
  font-weight: 900;
  font-size: 0.3em;
  letter-spacing: 0;
}

.room {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 14px;
  margin-top: 10px;
  font-size: 17px;
}

.room span {
  flex: none;
}

.room b {
  font-family: var(--num);
  font-weight: 400;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ticket .photo {
  height: min(var(--cover-height), 210px);
  aspect-ratio: auto;
  border-radius: 6px;
}

.ticket p {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  /* 给 g、y 一类的下半部分留位置，不被裁掉 */
  margin: 12px 0 -0.12em;
  padding-bottom: 0.12em;
  font-size: clamp(20px, min(5.6vw, 3.2vh), 26px);
  line-height: 1.28;
  overflow-wrap: anywhere;
}

.barcode {
  display: block;
  width: 100%;
  height: clamp(34px, 5.6vh, 54px);
  margin-top: 16px;
}

@media (max-height: 830px) and (max-width: 799px) {
  .first-visit {
    --cover-height: 19vh;
  }
}

@media (max-height: 700px) {
  .first-visit {
    --cover-height: 15vh;
  }

  hr:last-of-type {
    display: none;
  }
}

@media (min-width: 800px) and (max-height: 960px) {
  .first-visit {
    --cover-height: 14vh;
  }

  hr:last-of-type {
    display: none;
  }

  .ticket {
    padding-bottom: 24px;
  }

  .date {
    font-size: min(9vh, 80px);
  }

  hr {
    margin: 10px 0;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .rays {
    animation: spin 90s linear infinite var(--ambient);
  }

  .ticket {
    animation: print 1.25s cubic-bezier(0.25, 0.6, 0.3, 1) both;
  }
}

@keyframes spin {
  to {
    rotate: 360deg;
  }
}

@keyframes print {
  from {
    transform: translateY(-105%);
  }
  to {
    transform: none;
  }
}
</style>
