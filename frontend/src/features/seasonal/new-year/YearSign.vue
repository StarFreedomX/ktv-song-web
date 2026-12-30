<script setup lang="ts">
import { onUnmounted, ref } from "vue";

const now = new Date();
const year = now.getFullYear() + (now.getMonth() === 11 ? 1 : 0);
const midnight = new Date(year, 0, 1).getTime();
const seconds = ref(0);
let timer: number;

// 平时等到最后十秒才唤醒。每次对照本地时间，后台标签页恢复时不补播。
function update() {
  const left = midnight - Date.now();
  seconds.value = Math.ceil(left / 1000);
  if (left > 0) {
    const next = Math.min(seconds.value - 1, 10);
    timer = window.setTimeout(update, left - next * 1000);
  }
}
update();
onUnmounted(() => clearTimeout(timer));
</script>

<template>
  <div class="years" aria-hidden="true">
    <template v-if="seconds > 10"> {{ year - 1 }}<span></span> </template>
    <strong>{{ seconds > 0 && seconds <= 10 ? seconds : year }}</strong>
  </div>
</template>

<style scoped>
.years {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.7em;
  color: #ffe4fc;
  font:
    normal clamp(18px, 5.4vw, 24px)/1 "Karalive Pixel",
    monospace;
  text-shadow: 0 3px #382358;
}
strong {
  font-weight: inherit;
  color: #ffeb88;
}
span {
  width: 1em;
  height: 0.7em;
  background: #ffeb88;
  clip-path: polygon(
    0 0,
    36% 50%,
    0 100%,
    25% 100%,
    60% 50%,
    25% 0,
    40% 0,
    76% 50%,
    40% 100%,
    65% 100%,
    100% 50%,
    65% 0
  );
}
</style>
