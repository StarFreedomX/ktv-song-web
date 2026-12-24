<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { formatNumber } from "../format";
import { measureDigit } from "../lettering";
import { isWideScreen, prefersReducedMotion, tween } from "../motion";
import { usePlaying } from "../useDeck";

const props = defineProps<{
  value: number;
  unit: string;
  /** 占屏幕宽度的上限，vw */
  maxWidth: number;
  /** 字号上限，vh */
  maxHeight: number;
}>();

const text = computed(() => formatNumber(props.value));
const slots = computed(() => [...text.value].map(measureDigit));
const fontSize = computed(() => {
  const width = slots.value.reduce((sum, slot) => sum + slot, 0) + 0.5;
  return `min(${(props.maxWidth / width).toFixed(1)}vw, ${props.maxHeight}vh, ${isWideScreen() ? 300 : 999}px)`;
});

const progress = ref(prefersReducedMotion() ? 1 : 0);
watch(usePlaying(), () => tween(850, (value) => (progress.value = value)));

/** 每一位占最终数字的固定格子，滚动时只在格子里翻。 */
const digits = computed(() => {
  const current = Math.round(props.value * (1 - (1 - progress.value) ** 3));
  const rolling = [
    ...String(current).padStart(String(props.value).length, "0"),
  ];
  return [...text.value].map((char, i) => {
    const shown = /\d/.test(char) ? rolling.shift()! : char;
    const scale = Math.min(1, slots.value[i] / measureDigit(shown));
    return {
      char: shown,
      width: `${slots.value[i].toFixed(3)}em`,
      transform: scale < 1 ? `scaleX(${scale.toFixed(3)})` : undefined,
    };
  });
});
</script>

<template>
  <div class="number" :style="{ fontSize }">
    <span class="sr-only">{{ text }}</span>
    <span aria-hidden="true">
      <span
        v-for="(digit, i) in digits"
        :key="i"
        class="digit"
        :style="{ width: digit.width }"
      >
        <i class="rim" :style="{ transform: digit.transform }">{{
          digit.char
        }}</i>
        <i :style="{ transform: digit.transform }">{{ digit.char }}</i>
      </span>
    </span>
    <small>{{ unit }}</small>
  </div>
</template>

<style scoped>
.number {
  isolation: isolate;
  font-family: var(--num);
  font-weight: 400;
  line-height: 0.92;
  letter-spacing: -0.02em;
  white-space: nowrap;
}

.digit {
  display: inline-grid;
  justify-content: center;
}

.digit > i {
  grid-area: 1 / 1;
  position: relative;
  z-index: 1;
  font-style: normal;
}

/* 描边单独一层垫在下面，才不会盖住相邻的数字 */
.digit > .rim {
  z-index: 0;
  text-shadow: var(--digit-outline);
}

small {
  position: relative;
  z-index: 0;
  margin-left: 0.28em;
  font-family: var(--sans);
  font-weight: 900;
  font-size: 0.22em;
  letter-spacing: 0;
  text-shadow: var(--digit-outline);
}

@media (prefers-reduced-motion: no-preference) {
  .number {
    animation: year-pop 0.4s cubic-bezier(0.2, 1.3, 0.4, 1) both;
  }
}
</style>
