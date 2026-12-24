<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  useTemplateRef,
  watch,
} from "vue";
import { outlineShadow, singDuration, type SkinName } from "../lettering";
import { scrollBehavior } from "../motion";
import { providePlaying, useDeck } from "../useDeck";
import KaraokeLine from "./KaraokeLine.vue";

export type Line = string | { text: string; skin: SkinName };

const props = withDefaults(
  defineProps<{
    skin?: SkinName;
    lines?: Line[];
    /** 第一句字幕开始走字的时间，秒 */
    linesDelay?: number;
    linesOnTop?: boolean;
    /** 翻页按钮上的字，默认只有箭头 */
    nextLabel?: string;
  }>(),
  { skin: "pink", lines: () => [], linesDelay: 0.7 },
);
const emit = defineEmits<{
  /** 字体就绪、页面已排好版，可以画画布了 */
  prepare: [];
  play: [];
}>();

const deck = useDeck();
const root = useTemplateRef<HTMLElement>("root");
const playing = ref(false);
const near = ref(false);
providePlaying(playing);

const timedLines = computed(() => {
  let delay = props.linesDelay;
  return props.lines.map((line) => {
    const { text, skin } =
      typeof line === "string" ? { text: line, skin: props.skin } : line;
    const start = delay;
    delay += singDuration(text) + 0.15;
    return { text, skin, delay: start };
  });
});
const outlines = computed(() => ({
  "--outline": outlineShadow(props.skin, 0.085, 0.16, 24),
  "--digit-outline": outlineShadow(props.skin, 0.045, 0.1, 32),
}));

let observer: IntersectionObserver | undefined;
onMounted(() => {
  const page = root.value!;
  deck.register(page, () => {
    playing.value = true;
    emit("play");
  });
  // 只有当前页和相邻页的背景动画在动
  observer = new IntersectionObserver(
    ([entry]) => (near.value = entry.isIntersecting),
    { root: page.parentElement, rootMargin: "15% 0px" },
  );
  observer.observe(page);
  watch(deck.fontsReady, (ready) => ready && emit("prepare"), {
    immediate: true,
    flush: "post",
  });
});
onBeforeUnmount(() => observer?.disconnect());

const goNext = () =>
  root.value?.nextElementSibling?.scrollIntoView({
    behavior: scrollBehavior(),
  });
</script>

<template>
  <section
    ref="root"
    :class="['page', { waiting: !playing, near, 'lines-on-top': linesOnTop }]"
    :style="outlines"
  >
    <div class="art"><slot name="art" /></div>
    <div class="stage"><slot /></div>
    <slot name="front" />
    <slot name="footer">
      <div class="lines">
        <KaraokeLine
          v-for="line in timedLines"
          :key="line.text"
          v-bind="line"
        />
      </div>
      <button
        type="button"
        :class="['next', { labelled: nextLabel }]"
        :aria-label="nextLabel ? undefined : '下一页'"
        @click="goNext"
      >
        {{ nextLabel }}
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 9l7 7 7-7" />
        </svg>
      </button>
    </slot>
  </section>
</template>

<style scoped>
.page {
  --gutter: clamp(20px, 6vw, 90px);
  --ambient: paused;
  position: relative;
  isolation: isolate;
  height: 100vh;
  height: 100dvh;
  scroll-snap-align: start;
  scroll-snap-stop: always;
  overflow: hidden;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr) auto;
  padding: var(--page-top) var(--gutter)
    var(--page-bottom, calc(64px + env(safe-area-inset-bottom)));
}

.page.near {
  --ambient: running;
}

/* 还没轮到这一页：入场动画停在第一帧。 */
.page.waiting :deep(*),
.page.waiting :deep(*)::before,
.page.waiting :deep(*)::after {
  animation-play-state: paused !important;
}

.page.lines-on-top {
  grid-template-rows: auto minmax(0, 1fr);
}

.page.lines-on-top > .lines {
  grid-row: 1;
}

.page.lines-on-top > .stage {
  grid-row: 2;
}

.art {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}

.stage,
.lines {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 1120px;
  margin-inline: auto;
}

.stage {
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.lines {
  display: grid;
  justify-items: start;
  gap: 0.3em;
  font-size: clamp(24px, 6.6vw, 50px);
}

.lines > :last-child:not(:first-child) {
  justify-self: end;
}

.next {
  position: absolute;
  z-index: 4;
  bottom: calc(9px + env(safe-area-inset-bottom));
  left: 50%;
  translate: -50% 0;
  width: 52px;
  height: 46px;
  cursor: pointer;
  display: grid;
  place-items: center;
  color: var(--next-color, #fff);
}

.next svg {
  width: 28px;
  height: 28px;
  fill: none;
  stroke: currentColor;
  stroke-width: 3.4;
  stroke-linecap: round;
  stroke-linejoin: round;
  overflow: visible;
}

.next:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 3px;
}

.next.labelled {
  bottom: calc(22px + env(safe-area-inset-bottom));
  width: auto;
  height: 54px;
  padding: 0 20px 0 24px;
  display: flex;
  align-items: center;
  gap: 8px;
  border-radius: 14px;
  background: var(--yellow);
  color: var(--ink);
  font-size: 19px;
  white-space: nowrap;
  box-shadow: 0 5px 0 #c79a00;
}

.next.labelled:active {
  transform: translateY(4px);
  box-shadow: 0 1px 0 #c79a00;
}

.next.labelled svg {
  width: 20px;
  height: 20px;
}

@media (prefers-reduced-motion: no-preference) {
  .next svg {
    animation: nudge 1.8s ease-in-out infinite;
  }
}

@keyframes nudge {
  50% {
    transform: translateY(5px);
  }
}
</style>
