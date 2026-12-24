<script setup lang="ts">
import { useTemplateRef } from "vue";
import { createDotNumber } from "../canvas/dotNumber";
import ReportPage from "../components/ReportPage.vue";
import { formatNumber } from "../format";
import { prefersReducedMotion, tween } from "../motion";
import type { PersonReport, SiteReport } from "../types";

const props = defineProps<{ person: PersonReport; site: SiteReport }>();

const FACTS = [
  { key: "sessions", unit: "场", color: "#ffdf2b", tilt: "-3deg" },
  { key: "people", unit: "个昵称", color: "#ff8fb4", tilt: "2deg" },
  { key: "uniqueSongs", unit: "首不同的歌", color: "#3fe6bd", tilt: "-1.5deg" },
] as const;

const stage = useTemplateRef<HTMLCanvasElement>("stage");
const canvas = useTemplateRef<HTMLCanvasElement>("canvas");
let draw: ((progress: number) => void) | undefined;
function prepare() {
  draw = createDotNumber(canvas.value!, stage.value!, props.site.songs);
  draw(prefersReducedMotion() ? 1 : 0);
}
</script>

<template>
  <ReportPage
    class="site-total"
    skin="rainbow"
    :lines="[
      `今年大家点了 ${formatNumber(site.songs)} 首歌`,
      `其中 ${formatNumber(person.songs)} 首是你点的`,
    ]"
    @prepare="prepare"
    @play="tween(2100, (progress) => draw?.(progress))"
  >
    <div class="concert" aria-hidden="true">
      <canvas ref="stage"></canvas>
      <canvas ref="canvas"></canvas>
    </div>
    <div class="facts">
      <div
        v-for="(fact, i) in FACTS"
        :key="fact.key"
        :style="{ background: fact.color, rotate: fact.tilt, '--i': i }"
      >
        <b>{{ formatNumber(site[fact.key]) }}</b>{{ fact.unit }}
      </div>
    </div>
  </ReportPage>
</template>

<style scoped>
.site-total {
  background: radial-gradient(
    ellipse 92% 56% at 50% 25%,
    #401577,
    #21104d 58%,
    #100a2e
  );
}

.site-total :deep(.stage) {
  max-width: none;
}

.concert {
  position: relative;
  flex: 1;
  min-height: 0;
  margin: calc(-1 * var(--page-top)) calc(-1 * var(--gutter)) 0;
}

.site-total :deep(.lines) {
  font-size: clamp(18px, min(6.6vw, 6.6vh), 50px);
}
.site-total :deep(.lines .glow) {
  opacity: 0.2;
}

canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.facts {
  margin-bottom: clamp(16px, 5.8vh, 56px);
  display: flex;
  justify-content: center;
  gap: clamp(8px, 2.6vw, 26px);
}

.facts div {
  flex: 1;
  max-width: 220px;
  padding: 11px 6px 10px;
  border-radius: 7px;
  box-shadow: 0 4px #04011550;
  color: var(--ink);
  font-size: clamp(13px, 3.5vw, 17px);
  line-height: normal;
  text-align: center;
}

.facts b {
  display: block;
  font-family: var(--num);
  font-weight: 400;
  font-size: clamp(25px, 7vw, 42px);
  line-height: 1.1;
}

@media (min-width: 800px) and (max-height: 960px) {
  .facts {
    margin-bottom: 2vh;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .facts div {
    animation: year-pop 0.4s calc(1.5s + var(--i) * 110ms)
      cubic-bezier(0.2, 1.6, 0.4, 1) both;
  }
}
</style>
