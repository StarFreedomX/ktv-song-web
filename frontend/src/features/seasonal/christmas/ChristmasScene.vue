<script setup lang="ts">
import "./christmas.css";

const FLAKE_COUNT = 34;
const between = (min: number, max: number) => min + Math.random() * (max - min);

const flakes = Array.from({ length: FLAKE_COUNT }, (_, index) => {
  const crystal = index % 3 === 0;
  const fall = between(13, 24);
  return {
    crystal,
    pink: index % 4 === 0,
    fall: {
      left: `${((index + Math.random()) / FLAKE_COUNT) * 100}%`,
      animationDuration: `${fall}s`,
      animationDelay: `${-between(0, fall)}s`,
    },
    sway: {
      width: `${crystal ? between(12, 18) : between(4, 8)}px`,
      opacity: between(0.55, 1),
      animationDuration: `${between(4, 7)}s`,
      animationDelay: `${-between(0, 7)}s`,
    },
  };
}).sort(() => Math.random() - 0.5);
</script>

<template>
  <div class="christmas-scene" aria-hidden="true">
    <div class="christmas-lights">
      <div class="lights"></div>
      <div class="lights lights-glow-a"></div>
      <div class="lights lights-glow-b"></div>
    </div>
    <div
      v-for="(flake, index) in flakes"
      :key="index"
      class="flake"
      :class="{ pink: flake.pink }"
      :style="flake.fall"
    >
      <svg viewBox="-13 -13 26 26" :style="flake.sway">
        <g v-if="flake.crystal">
          <path
            v-for="angle in [0, 60, 120, 180, 240, 300]"
            :key="angle"
            d="M0 0V-12M-3.5-10 0-6.5 3.5-10"
            :transform="`rotate(${angle})`"
          />
        </g>
        <circle v-else r="12" />
      </svg>
    </div>
  </div>
</template>

<style scoped>
/* 与页面底纹同层，位于所有内容之下。 */
.christmas-scene {
  position: fixed;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
}

.christmas-lights {
  transition: translate 0.3s ease;
}

.lights {
  position: absolute;
  inset: 0 0 auto;
  height: 30px;
  background: url("./art/lights.svg") top center repeat-x;
}

.lights-glow-a {
  background-image: url("./art/lights-glow-a.svg");
  animation: glow 3.6s ease-in-out infinite alternate;
}

.lights-glow-b {
  background-image: url("./art/lights-glow-b.svg");
  animation: glow 3.6s ease-in-out -3.6s infinite alternate;
}

.flake {
  position: absolute;
  top: -20px;
  color: light-dark(#b9d8f3, rgba(214, 232, 250, 0.38));
  animation: fall linear infinite;
  will-change: transform;
}

.flake.pink {
  color: light-dark(#ffc0d5, rgba(255, 143, 179, 0.42));
}

.flake svg {
  display: block;
  animation: sway ease-in-out infinite alternate;
}

.flake path {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.flake circle {
  fill: currentColor;
}

@keyframes glow {
  from {
    opacity: 0.15;
  }
  to {
    opacity: 1;
  }
}

@keyframes fall {
  to {
    transform: translateY(calc(100vh + 40px));
  }
}

@keyframes sway {
  from {
    transform: translateX(-16px) rotate(-60deg);
  }
  to {
    transform: translateX(16px) rotate(60deg);
  }
}

@media (max-width: 640px) {
  .flake:nth-child(n + 22) {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .flake {
    display: none;
  }
  .lights-glow-a,
  .lights-glow-b {
    animation: none;
    opacity: 0.6;
  }
}
</style>
