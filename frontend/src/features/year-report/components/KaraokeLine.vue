<script setup lang="ts">
import { computed, useId } from "vue";
import {
  getSkin,
  measureText,
  singDuration,
  type SkinName,
} from "../lettering";
import { useDeck } from "../useDeck";

const props = withDefaults(
  defineProps<{
    text: string;
    skin: SkinName;
    as?: "p" | "h1" | "b";
    /** 开始走字的时间，秒；不填就不走字 */
    delay?: number;
  }>(),
  { as: "p" },
);

const id = useId();
const { fontsReady } = useDeck();
const width = computed(() => {
  // 字体换好后字宽会变，重新量一次
  void fontsReady.value;
  return measureText(props.text);
});
const skin = computed(() => getSkin(props.skin));
const gradient = computed(() =>
  skin.value.horizontal
    ? { x1: 0, y1: 0, x2: width.value, y2: 0 }
    : { x1: 0, y1: 4, x2: 0, y2: 98 },
);
const layers = computed(() =>
  props.delay === undefined ? ["plain"] : ["plain", "sung"],
);
const paint = (layer: string) => `url(#${id}-${layer})`;
</script>

<template>
  <component :is="as" class="line" :style="{ '--w': (width / 100).toFixed(3) }">
    <span class="sr-only">{{ text }}</span>
    <svg
      v-for="layer in layers"
      :key="layer"
      :class="layer"
      :style="{
        '--duration': `${singDuration(text)}s`,
        '--delay': `${delay ?? 0}s`,
      }"
      :viewBox="`-30 -30 ${width + 60} 178`"
      aria-hidden="true"
    >
      <linearGradient
        :id="`${id}-${layer}`"
        gradientUnits="userSpaceOnUse"
        v-bind="gradient"
      >
        <stop
          v-for="(color, i) in skin.colors"
          :key="i"
          :offset="i / (skin.colors.length - 1)"
          :stop-color="color"
        />
      </linearGradient>
      <template v-if="layer === 'plain'">
        <text class="glow" y="88" :stroke="paint(layer)">{{ text }}</text>
        <text class="face" y="88" :stroke="paint(layer)">{{ text }}</text>
      </template>
      <template v-else>
        <text class="rim" y="88" :stroke="paint(layer)">{{ text }}</text>
        <text class="edge" y="88">{{ text }}</text>
        <text y="88" :fill="paint(layer)">{{ text }}</text>
      </template>
    </svg>
  </component>
</template>

<style scoped>
.line {
  position: relative;
  /* 太长就缩小字号，保证一行放得下 */
  font-size: var(
    --line-size,
    min(1em, calc((100vw - 2 * var(--gutter)) / var(--w)))
  );
  line-height: 0;
  display: flow-root;
}

svg {
  display: block;
  overflow: visible;
  margin: -0.3em;
  width: calc((var(--w) + 0.6) * 1em);
  max-width: none;
  height: 1.78em;
}

.sung {
  position: absolute;
  left: 0;
  top: 0;
}

text {
  font-family: var(--sans);
  font-weight: 900;
  font-size: 100px;
  stroke-linejoin: round;
}

/* 走字前：白字、渐变描边，外面一层光 */
.glow {
  fill: none;
  stroke-width: 26;
  filter: blur(7px);
  opacity: 0.75;
}

.face {
  fill: #fff;
  stroke-width: 17;
  paint-order: stroke;
}

/* 走字后：渐变字、白描边，外圈细描边 */
.rim {
  fill: none;
  stroke-width: 24;
}

.edge {
  fill: none;
  stroke: #fff;
  stroke-width: 17;
}

@media (prefers-reduced-motion: no-preference) {
  .sung {
    animation: sing var(--duration) linear var(--delay) both;
  }
}

@keyframes sing {
  from {
    clip-path: inset(0 100% 0 0);
  }
  to {
    clip-path: inset(0);
  }
}
</style>
