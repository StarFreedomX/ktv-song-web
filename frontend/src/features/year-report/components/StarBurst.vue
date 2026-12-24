<script setup lang="ts">
defineProps<{ value: number; unit: string }>();

const POINTS = 14;
const star = (radius: number) =>
  Array.from({ length: POINTS * 2 }, (_, i) => {
    const angle = (i / POINTS) * Math.PI;
    const r = radius * (i % 2 ? 0.8 : 1);
    return `${50 + Math.sin(angle) * r},${50 - Math.cos(angle) * r}`;
  }).join(" ");
</script>

<template>
  <div class="burst">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <polygon class="rim" :points="star(50)" />
      <polygon class="fill" :points="star(47)" />
    </svg>
    <span
      >{{ value }}<small>{{ unit }}</small></span
    >
  </div>
</template>

<style scoped>
.burst {
  position: absolute;
  z-index: 3;
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  color: var(--ink);
  line-height: 1;
  text-align: center;
}

svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  filter: drop-shadow(0 5px 0 rgb(28 10 43 / 28%));
}

polygon {
  stroke-linejoin: round;
}

.rim {
  fill: #fff;
  stroke: #fff;
  stroke-width: 7;
}

.fill {
  fill: var(--yellow);
  stroke: var(--yellow);
  stroke-width: 2;
}

span {
  position: relative;
  font-family: var(--num);
  font-weight: 400;
}

small {
  display: block;
  margin-top: 0.12em;
  font-family: var(--sans);
  font-weight: 900;
  font-size: 0.46em;
}

@media (prefers-reduced-motion: no-preference) {
  .burst {
    animation: year-pop 0.45s var(--burst-delay, 0.85s)
      cubic-bezier(0.2, 1.7, 0.4, 1) both;
  }
}
</style>
