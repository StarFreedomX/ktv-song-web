<script setup lang="ts">
import { createRandom } from "../format";
import { isWideScreen } from "../motion";
import { personColor } from "../palette";

/** 一个人一根荧光棒，人多时分几排站。 */
const props = defineProps<{ count: number }>();

const SHADES = ["#0d0420", "#160932", "#221048", "#2d1660"];

function arrange(count: number) {
  const wide = isWideScreen();
  const limits = wide ? [5, 12] : [3, 7, 13];
  const rows = limits.filter((limit) => count > limit).length + 1;
  const perRow = Math.ceil(count / rows);
  // 屏幕越扁，人越小，免得挡住上面的字
  const squeeze = Math.min(1, innerHeight / innerWidth / 2.05);
  const width = wide
    ? [28, 20, 14][rows - 1]
    : [42, 38, 32, 27][rows - 1] * squeeze;
  const rise = wide ? 5.5 : [0, 12, 8.5, 7][rows - 1] * squeeze;
  const base = wide ? 4 : count <= 3 ? 6 : 5;
  const random = createRandom(count * 97 + 5);

  let index = count;
  return Array.from({ length: rows }, (_, i) => rows - 1 - i).flatMap((row) => {
    const inRow = row === 0 ? count - perRow * (rows - 1) : perRow;
    const spacing = 100 / inRow;
    const shift = inRow > 2 ? (row % 2 ? spacing / 4 : -spacing / 8) : 0;
    return Array.from({ length: inRow }, (_, i) => ({
      color: personColor(--index),
      shade: SHADES[row],
      style: {
        left: `${Math.max(7, Math.min(93, (i + 0.5) * spacing + shift))}%`,
        bottom: `${row * rise + base}vh`,
        width: `${width * (1 - row * 0.08)}${wide ? "vh" : "vw"}`,
        "--duration": `${0.75 + random() * 0.35}s`,
        "--delay": `${-random() * 1.5}s`,
      },
    }));
  });
}
const people = arrange(props.count);
</script>

<template>
  <svg
    v-for="(person, i) in people"
    :key="i"
    class="person"
    viewBox="0 0 140 320"
    :style="person.style"
    aria-hidden="true"
  >
    <g class="arm" stroke-linecap="round">
      <path d="M84 268L92 158" :stroke="person.shade" stroke-width="25" />
      <g :stroke="person.color">
        <path d="M93 142L99 24" stroke-width="44" opacity=".2" />
        <path d="M93 142L99 24" stroke-width="29" opacity=".35" />
        <path d="M93 142L99 24" stroke-width="17" />
      </g>
      <path d="M94 134L99 28" stroke="#fff" stroke-width="6" opacity=".85" />
      <rect x="80" y="140" width="25" height="30" rx="9" :fill="person.shade" />
    </g>
    <circle cx="48" cy="212" r="35" :fill="person.shade" />
    <path d="M-14 900V296q0-42 44-42h36q44 0 44 42v604z" :fill="person.shade" />
  </svg>
</template>

<style scoped>
.person {
  position: absolute;
  translate: -50% 0;
  max-width: none;
  overflow: visible;
}

.arm {
  transform-origin: 86px 262px;
}

@media (prefers-reduced-motion: no-preference) {
  .arm {
    animation: wave var(--duration) ease-in-out var(--delay) infinite alternate
      var(--ambient);
  }
}

@keyframes wave {
  from {
    transform: rotate(-13deg);
  }
  to {
    transform: rotate(12deg);
  }
}
</style>
