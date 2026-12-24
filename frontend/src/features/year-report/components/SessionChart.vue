<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef } from "vue";
import { formatDay } from "../format";
import type { PersonSession } from "../types";

const props = defineProps<{ sessions: PersonSession[] }>();

const most = computed(() => Math.max(...props.sessions.map((s) => s.songs)));
const peak = computed(() =>
  props.sessions.findIndex((s) => s.songs === most.value),
);
const gap = computed(() => {
  const { length } = props.sessions;
  if (length < 16) return "clamp(7px, 1.4vw, 14px)";
  return length < 32 ? "4px" : "clamp(2px, 0.4vw, 6px)";
});

const chart = useTemplateRef<HTMLElement>("chart");
const bars = useTemplateRef<HTMLElement[]>("bars");
const tip = useTemplateRef<HTMLElement>("tip");
const active = ref<number | null>(null);
const tipLeft = ref(0);
const peakLeft = ref(0);
const tipText = computed(() => {
  if (active.value === null) return "";
  const { date, roomId, songs } = props.sessions[active.value];
  return `${formatDay(date)} ${roomId} 房间，${songs} 首`;
});

const centerOf = (i: number) => {
  const bar = bars.value![i];
  return bar.offsetLeft + bar.offsetWidth / 2;
};

onMounted(() => (peakLeft.value = Math.max(12, centerOf(peak.value))));

async function showNearest(event: PointerEvent) {
  const box = chart.value!.getBoundingClientRect();
  const x = event.clientX - box.left;
  const distances = props.sessions.map((_, i) => Math.abs(centerOf(i) - x));
  active.value = distances.indexOf(Math.min(...distances));
  await nextTick();
  if (active.value === null || !tip.value) return;
  const half = tip.value.offsetWidth / 2;
  tipLeft.value = Math.max(
    half,
    Math.min(box.width - half, centerOf(active.value)),
  );
}
</script>

<template>
  <div class="session-chart">
    <div
      ref="chart"
      class="bars"
      role="img"
      :aria-label="`每场点歌数，最多一场 ${most} 首`"
      :style="{ gap }"
      @pointermove="showNearest"
      @pointerdown="showNearest"
      @pointerleave="active = null"
    >
      <i
        v-for="(session, i) in sessions"
        :key="i"
        ref="bars"
        :class="{ peak: i === peak, active: i === active }"
        :style="{ '--height': session.songs / most, '--i': i }"
      ></i>
      <div
        ref="tip"
        class="tip"
        :style="{ left: `${tipLeft}px`, opacity: active === null ? 0 : 1 }"
      >
        {{ tipText }}
      </div>
      <div
        v-show="active === null"
        class="most"
        :style="{ left: `${peakLeft}px` }"
      >
        {{ most }}
      </div>
    </div>
    <div class="reflection" aria-hidden="true">
      <div class="bars" :style="{ gap }">
        <i
          v-for="(session, i) in sessions"
          :key="i"
          :class="{ peak: i === peak }"
          :style="{ '--height': session.songs / most, '--i': i }"
        ></i>
      </div>
    </div>
    <div class="axis">
      <span>{{ formatDay(sessions[0].date) }}</span>
      <span>{{ formatDay(sessions.at(-1)!.date) }}</span>
    </div>
  </div>
</template>

<style scoped>
.bars {
  position: relative;
  height: clamp(150px, 25vh, 240px);
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  touch-action: pan-y;
}

.bars i {
  --segments: repeating-linear-gradient(0deg, #000 0 7px, #0000 7px 10px);
  flex: 1;
  max-width: 34px;
  height: calc(var(--height) * 100%);
  min-height: 4px;
  background: var(--pink);
  -webkit-mask: var(--segments);
  mask: var(--segments);
  transform-origin: bottom;
}

.bars .peak {
  background: var(--yellow);
}

.bars .active {
  background: #fff;
}

.tip,
.most {
  position: absolute;
  transform: translateX(-50%);
  white-space: nowrap;
  pointer-events: none;
}

.tip {
  bottom: calc(100% + 8px);
  z-index: 3;
  padding: 6px 11px;
  border-radius: 8px;
  background: #fff;
  color: var(--ink);
  font-size: 15px;
}

.most {
  bottom: calc(100% + 5px);
  font-family: var(--num);
  font-weight: 400;
  font-size: 18px;
}

.reflection {
  --fade-out: linear-gradient(#000, #0000);
  height: clamp(50px, 9vh, 90px);
  margin-top: 5px;
  overflow: hidden;
  opacity: 0.34;
  -webkit-mask: var(--fade-out);
  mask: var(--fade-out);
}

.reflection .bars {
  transform: scaleY(-1);
}

.axis {
  display: flex;
  justify-content: space-between;
  margin-top: 9px;
  color: #d8c4f0;
  font-size: 15px;
}

@media (prefers-reduced-motion: no-preference) {
  .bars i {
    animation: grow-up 0.6s cubic-bezier(0.2, 0.9, 0.25, 1.15)
      calc(var(--i) * 13ms) both;
  }

  .most {
    animation: fade 0.25s 0.55s backwards;
  }
}

@keyframes fade {
  from {
    opacity: 0;
  }
}

@keyframes grow-up {
  from {
    transform: scaleY(0);
  }
}
</style>
