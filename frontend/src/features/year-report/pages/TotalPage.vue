<script setup lang="ts">
import { computed } from "vue";
import BigNumber from "../components/BigNumber.vue";
import MicrophoneIcon from "../components/MicrophoneIcon.vue";
import ReportPage from "../components/ReportPage.vue";
import SessionChart from "../components/SessionChart.vue";
import type { PersonReport } from "../types";

const props = defineProps<{ person: PersonReport }>();

const BEAMS = [
  { left: "8%", color: "#ff3377", angle: "-16deg", duration: "5s" },
  { left: "36%", color: "#2f6bff", angle: "7deg", duration: "6.5s" },
  { left: "66%", color: "#a03bff", angle: "-6deg", duration: "5.8s" },
  { left: "94%", color: "#ff7a1f", angle: "15deg", duration: "7s" },
];

const lines = computed(() => {
  const { songs, percentile, sessions } = props.person;
  if (!sessions.length)
    return [`今年你一共点了 ${songs} 首歌`, "明年再来一起唱"];
  return [
    `今年你来唱了 ${sessions.length} 场`,
    percentile >= 50
      ? `点歌数超过了 ${percentile}% 的人`
      : `一共点了 ${songs} 首歌`,
  ];
});
</script>

<template>
  <ReportPage class="total" skin="ice" :lines lines-on-top>
    <template #art>
      <div class="floor"></div>
      <div
        v-for="beam in BEAMS"
        :key="beam.left"
        class="beam"
        :style="{
          left: beam.left,
          '--color': beam.color,
          '--angle': beam.angle,
          '--duration': beam.duration,
        }"
      ></div>
    </template>
    <BigNumber
      class="songs"
      :value="person.songs"
      unit="首"
      :max-width="92"
      :max-height="24"
    />
    <SessionChart
      v-if="person.sessions.length >= 4"
      class="chart"
      :sessions="person.sessions"
    />
    <div v-else class="solo"><MicrophoneIcon color="#ff3377" /></div>
  </ReportPage>
</template>

<style scoped>
.total {
  background: linear-gradient(var(--night) 0 58%, #2a0f55 58% 100%);
}

.floor {
  position: absolute;
  inset: 58% 0 0;
  background: repeating-linear-gradient(
    90deg,
    rgb(255 255 255 / 5%) 0 1px,
    transparent 1px 8.333%
  );
}

.beam {
  position: absolute;
  top: -6%;
  width: 96vmin;
  height: 125%;
  margin-left: -48vmin;
  rotate: var(--angle);
  transform-origin: 50% 0;
  clip-path: polygon(47% 0, 53% 0, 100% 100%, 0 100%);
  background: linear-gradient(var(--color), transparent 78%);
  mix-blend-mode: screen;
  opacity: 0.72;
}

.total :deep(.stage) {
  justify-content: flex-start;
  padding-top: 2vh;
}

.chart {
  margin: auto 0 2vh;
}

.solo {
  display: flex;
  justify-content: center;
  margin: auto 0;
}

.solo svg {
  height: min(44vh, 400px);
  overflow: visible;
}

@media (max-height: 700px) {
  .solo {
    align-items: flex-end;
  }

  .solo svg {
    height: 36vh;
  }
}

@media (min-width: 800px) {
  .songs {
    font-size: min(20vw, 19vh) !important;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .beam {
    animation: sway var(--duration) ease-in-out infinite alternate
      var(--ambient);
  }

  .solo {
    animation: year-bob 2.4s ease-in-out infinite alternate var(--ambient);
  }
}

@keyframes sway {
  from {
    rotate: calc(var(--angle) - 9deg);
  }
  to {
    rotate: calc(var(--angle) + 9deg);
  }
}
</style>
