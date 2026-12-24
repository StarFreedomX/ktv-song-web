<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { textWidth } from "../format";
import { prefersReducedMotion } from "../motion";
import KaraliveMark from "./KaraliveMark.vue";

const props = defineProps<{ name: string }>();
const emit = defineEmits<{ admit: [] }>();
const nameSize = computed(
  () => `${Math.max(4.2, Math.min(9.8, 62 / textWidth(props.name)))}cqw`,
);

const phase = ref<"idle" | "dragging" | "returning" | "admitted">("idle");
const pointers = new Map<number, number>();
const shift = ref(0);
let width = 0;
let origin = 0;
let direction = 1;
let resetTimer: ReturnType<typeof setTimeout>;

// 白票联跟手移动，圆环始终位于它让出的空间正中。
const position = computed(() => {
  const progress = Math.min(1, Math.abs(shift.value));
  return {
    "--shift": `${shift.value * 100}%`,
    "--remaining": 100 * (1 - progress),
    "--slide": `${-direction * 50 * (1 - progress)}cqw`,
    "--scale": Math.min(1, progress * 1.85),
  };
});

// 单、双指都按触点中心算位移。增减手指时重设起点，票联不会跳动。
function center() {
  let sum = 0;
  for (const x of pointers.values()) sum += x;
  return sum / pointers.size;
}

function press(event: PointerEvent) {
  if (phase.value === "admitted" || event.button !== 0) return;
  const button = event.currentTarget as HTMLButtonElement;
  if (!pointers.size) {
    clearTimeout(resetTimer);
    width = button.offsetWidth;
    shift.value = 0;
    phase.value = "dragging";
  }
  pointers.set(event.pointerId, event.clientX);
  origin = center() - shift.value * width;
  button.setPointerCapture(event.pointerId);
}

function move(event: PointerEvent) {
  if (!pointers.has(event.pointerId)) return;
  pointers.set(event.pointerId, event.clientX);
  const dx = center() - origin;
  if (dx) direction = Math.sign(dx);
  shift.value = dx / width;
}

function release(event: PointerEvent) {
  if (!pointers.has(event.pointerId)) return;
  move(event);
  pointers.delete(event.pointerId);
  if (pointers.size) {
    origin = center() - shift.value * width;
    return;
  }
  if (Math.abs(shift.value) * width >= Math.min(110, width * 0.28)) admit();
  else cancel();
}

function cancel() {
  if (phase.value !== "dragging") return;
  pointers.clear();
  if (Math.abs(shift.value) * width > 4 && !prefersReducedMotion()) {
    phase.value = "returning";
    resetTimer = setTimeout(() => (phase.value = "idle"), 200);
  } else phase.value = "idle";
  shift.value = 0;
}

function admit() {
  if (phase.value === "admitted" || pointers.size) return;
  clearTimeout(resetTimer);
  phase.value = "admitted";
  shift.value = direction * 1.1;
  emit("admit");
}

// 键盘和辅助技术可直接激活按钮，轻点票面不会划票。
defineExpose({ admit });
onMounted(() => addEventListener("blur", cancel));
onBeforeUnmount(() => {
  removeEventListener("blur", cancel);
  clearTimeout(resetTimer);
});
</script>

<template>
  <div class="stub" :class="phase" :style="position">
    <div class="paper" aria-hidden="true">
      <div class="info">
        <div class="holder">
          <KaraliveMark class="watermark" />
          <span class="icon">
            <svg viewBox="0 0 36 36" fill="currentColor">
              <path
                d="M5 7a3 3 0 0 0-3 3v5a3.5 3.5 0 0 1 0 7v4a3 3 0 0 0 3 3h26a3 3 0 0 0 3-3v-4a3.5 3.5 0 0 1 0-7v-5a3 3 0 0 0-3-3z"
              />
              <path
                d="M24 7v22"
                stroke="#fff"
                stroke-width="2"
                stroke-dasharray="3 2"
              />
            </svg>
          </span>
          <span class="name" :style="{ fontSize: nameSize }">{{ name }}</span>
        </div>
        <div class="press">
          <svg viewBox="0 0 28 28">
            <path
              d="M7 12a7 7 0 1 1 12 0M11 18V9a2 2 0 0 1 4 0v6l3-1 5 2v5l-2 5H10l-6-8a2 2 0 0 1 3-2l4 3"
            /></svg
          >按住票面
        </div>
      </div>
      <div class="swipe">
        <i v-for="n in 2" :key="n"
          ><svg viewBox="0 0 100 100">
            <path
              d="M50 6 64 34 95 38 72 60 78 91 50 76 22 91 28 60 5 38 36 34Z"
            /></svg
        ></i>
        <div class="guide">
          <svg v-for="n in 2" :key="n" viewBox="0 0 47 28">
            <path d="m4 5 8 9-8 9" opacity=".3" />
            <path d="m19 5 8 9-8 9" opacity=".62" />
            <path d="m34 5 8 9-8 9" />
          </svg>
        </div>
      </div>
      <div class="pass">
        <div class="seal">
          <svg class="stamp-ring" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="55" />
            <circle class="progress" cx="60" cy="60" r="55" pathLength="100" />
          </svg>
          <svg class="mark" viewBox="0 0 120 120" lang="ja">
            <circle cx="60" cy="60" r="49.5" stroke-width="1.5" />
            <path d="M19 45h82M19 75h82" stroke-width="2" />
            <text x="60" y="67.5">入場済み</text>
            <path
              fill="white"
              stroke="none"
              d="M60 16l3.4 7.9 8.6.9-6.6 5.7 2 8.5-7.4-4.6-7.4 4.6 2-8.5-6.6-5.7 8.6-.9z"
            />
            <path
              stroke-width="1.6"
              d="M36 32h6m-2-6 5 1.8m-6 10 6-2.2m39-3.6h-6m2-6-5 1.8m6 10-6-2.2"
            />
            <text x="60" y="89" class="lettering">karalive</text>
            <path d="M50 95h20" stroke-width="1.7" />
          </svg>
        </div>
      </div>
    </div>
    <button
      type="button"
      class="check"
      :aria-label="`${name}，按住票面横划入场，键盘按回车`"
      @pointerdown.prevent="press"
      @pointermove="move"
      @pointerup="release"
      @pointercancel="cancel"
      @lostpointercapture="pointers.has($event.pointerId) && cancel()"
      @click="!$event.detail && admit()"
    ></button>
    <span class="sr-only" role="status">{{
      phase === "admitted" ? "已入场" : ""
    }}</span>
  </div>
</template>

<style scoped>
.paper {
  position: relative;
  width: 100%;
  height: 61cqw;
  color: white;
  overflow: hidden;
  background: white;
  border-radius: 0 0 5cqw 5cqw;
  mask:
    radial-gradient(3.1cqw at left top, transparent 96%, black 100%) left / 51%
      100% no-repeat,
    radial-gradient(3.1cqw at right top, transparent 96%, black 100%) right/51%
      100% no-repeat;
}
.info,
.swipe,
.pass {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.info {
  z-index: 3;
  background: linear-gradient(135deg, #fb3a80, #eb216c 67%, #e81967);
}
.info::before {
  position: absolute;
  content: "";
  inset: 0;
  background: linear-gradient(
    112deg,
    transparent 50%,
    #ffffff0d 50%,
    #ffffff00 70%
  );
}
.holder {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 4.6cqw;
  width: 100%;
  padding-inline: 7.4cqw;
  flex: 1;
}
.icon {
  flex: none;
  width: 15.3cqw;
  height: 15.3cqw;
  border-radius: 50%;
  color: #f52c75;
  background: white;
  display: grid;
  place-items: center;
}
.icon svg {
  height: 64%;
  width: 64%;
  overflow: visible;
}
.name {
  min-width: 0;
  position: relative;
  z-index: 1;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
  line-height: 1.26;
  letter-spacing: -0.02em;
  padding-block: 0.08em;
}
.watermark {
  position: absolute;
  right: 5cqw;
  top: 0;
  width: 23cqw;
  height: 42cqw;
  opacity: 0.1;
  fill: #fff;
}
.press {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 5cqw;
  gap: 2.3cqw;
  border-top: 1px solid #ffffff60;
  width: 85%;
  height: 18cqw;
  font-weight: 800;
  position: relative;
}
.press svg {
  width: 7cqw;
  overflow: visible;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.8;
}
.check {
  position: absolute;
  inset: 0;
  z-index: 2;
  border-radius: 5cqw;
  overflow: hidden;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  cursor: grab;
}
.check:focus-visible {
  outline-offset: -0.8cqw;
  outline: 3px solid white;
}
.check:active {
  cursor: grabbing;
}
.dragging .check:focus-visible,
.admitted .check:focus-visible {
  outline: none;
}
.swipe {
  background: linear-gradient(170deg, #fff 40%, #f4fffa);
  z-index: 2;
  transform: translateX(var(--shift));
  box-shadow: 0 0 5cqw #055f5d40;
}
.guide {
  position: absolute;
  inset: 0 8%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  pointer-events: none;
}
.guide svg {
  height: 4.5cqw;
  stroke-width: 4.5;
  fill: none;
  stroke: #08bd88;
  stroke-linejoin: round;
  stroke-linecap: round;
}
.guide svg:first-child {
  scale: -1 1;
}
.swipe i {
  position: absolute;
  top: 50%;
  left: calc(100% / 3);
  translate: -50% -50%;
  width: 12cqw;
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: linear-gradient(150deg, #27e99c, #00c986);
  box-shadow: 0 0.58cqw #00a97c;
}
.swipe i + i {
  left: calc(200% / 3);
}
.swipe i svg {
  width: 75%;
  fill: white;
  stroke: white;
  stroke-width: 3.5;
  stroke-linejoin: round;
}
.pass {
  z-index: 1;
  color: white;
  background:
    repeating-linear-gradient(
      126deg,
      #ffffff00 0 3.2cqw,
      #ffffff08 3.2cqw 6.4cqw
    ),
    linear-gradient(133deg, #00bc86, #009773);
}
.seal {
  position: relative;
  width: 47cqw;
  aspect-ratio: 1;
  transform: translateX(var(--slide)) scale(var(--scale));
}
.stamp-ring,
.mark {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.stamp-ring {
  fill: none;
  stroke: #ffffff42;
  stroke-width: 3.7;
  transform: rotate(-90deg);
}
.stamp-ring .progress {
  stroke: white;
  stroke-linecap: round;
  stroke-dasharray: 100;
  stroke-dashoffset: var(--remaining);
}
.mark {
  fill: none;
  stroke: white;
  stroke-linejoin: round;
  stroke-linecap: round;
  transform: rotate(-11deg);
  opacity: 0;
}
.mark text {
  font-family:
    "Hiragino Sans", "Yu Gothic", "Noto Sans JP", "PingFang SC", sans-serif;
  font-size: 19.6px;
  letter-spacing: 0.5px;
  fill: white;
  stroke: none;
  font-weight: 700;
  text-anchor: middle;
}
.mark .lettering {
  font-family: var(--num);
  letter-spacing: 0;
  font-weight: 400;
  font-size: 7px;
  stroke: none;
}
.admitted .mark {
  opacity: 1;
}
:is(.dragging, .returning, .admitted) .info {
  opacity: 0;
}
.admitted .check {
  cursor: default;
}
@media (prefers-reduced-motion: no-preference) {
  .info {
    transition: opacity 0.1s;
  }
  .swipe,
  .seal {
    transition: transform 0.2s cubic-bezier(0.21, 0.76, 0.3, 1);
  }
  .stamp-ring .progress {
    transition: stroke-dashoffset 0.2s cubic-bezier(0.21, 0.76, 0.3, 1);
  }
  .dragging .swipe,
  .dragging .seal,
  .dragging .stamp-ring .progress {
    transition: none;
  }
  .admitted .mark {
    animation: stamp 0.25s 0.2s both;
  }
  .admitted .stamp-ring {
    animation: impact 0.24s 0.2s ease-out both;
  }
  @keyframes stamp {
    0% {
      opacity: 0;
      transform: scale(1.72) rotate(-17deg);
    }
    40% {
      opacity: 1;
      transform: scale(0.91) rotate(-11deg);
    }
    68% {
      transform: scale(1.035) rotate(-11deg);
    }
    100% {
      opacity: 1;
      transform: scale(1) rotate(-11deg);
    }
  }
  @keyframes impact {
    42% {
      transform: scale(0.96) rotate(-90deg);
    }
  }
}
</style>
