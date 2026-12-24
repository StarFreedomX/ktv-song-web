<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import KaraokeLine from "../components/KaraokeLine.vue";
import MicrophoneIcon from "../components/MicrophoneIcon.vue";
import ReportPage, { type Line } from "../components/ReportPage.vue";
import StarBurst from "../components/StarBurst.vue";
import { textWidth } from "../format";
import { measureText } from "../lettering";
import { fitCanvas, isWideScreen } from "../motion";
import type { PersonReport } from "../types";
import { useDeck } from "../useDeck";

const props = defineProps<{
  person: PersonReport;
  partner: NonNullable<PersonReport["partner"]>;
}>();

const { fontsReady } = useDeck();
const lines = computed<Line[]>(() => {
  const { name, sessions, sharedCount } = props.partner;
  const space = /^[\x21-\x7e]/.test(name) ? " " : "";
  return [
    {
      text:
        textWidth(name) <= 6
          ? `和你唱得最多的是${space}${name}`
          : "这是今年和你唱得最多的人",
      skin: "pink",
    },
    {
      text: sharedCount
        ? `有 ${sharedCount} 首歌，你们都点过`
        : `你们一起唱了 ${sessions} 场`,
      skin: "orange",
    },
  ];
});

/** 名字越短字越大。 */
const nameSizes = computed(() => {
  void fontsReady.value;
  const [share, max] = isWideScreen() ? [38, 74] : [73, 86];
  return [props.person.name, props.partner.name].map((name) => {
    const size = Math.min(17, share / (measureText(name) / 100));
    return `clamp(26px, ${size.toFixed(1)}vw, ${max}px)`;
  });
});

const canvas = useTemplateRef<HTMLCanvasElement>("canvas");
/** 两种底色的分界处，蓝色网点逐排变小，过渡到粉色。 */
function drawBoundary() {
  const { context, width, height } = fitCanvas(canvas.value!);
  const step = isWideScreen() ? 20 : 15;
  const angle = Math.atan2(height * 0.38, width);
  const length = Math.hypot(width, height) / step + 4;
  context.fillStyle = "#2f6bff";
  for (let row = 0; row < 9; row++) {
    const offset = row * step * 0.86;
    const radius = step * 0.62 * (1 - row / 9.5);
    for (let i = -4; i < length; i++) {
      const along = (i + (row % 2 ? 0.5 : 0)) * step;
      const x = along * Math.cos(angle) - Math.sin(angle) * offset;
      const y =
        height * 0.68 - along * Math.sin(angle) - Math.cos(angle) * offset;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    }
  }
}
</script>

<template>
  <ReportPage class="partner" :lines @prepare="drawBoundary">
    <template #art>
      <div class="half"></div>
      <canvas ref="canvas"></canvas>
    </template>
    <div class="microphones">
      <MicrophoneIcon class="microphone mine" color="#ff7aa5" />
      <MicrophoneIcon class="microphone theirs" color="#7da5ff" />
      <StarBurst class="together" :value="partner.sessions" unit="场" />
    </div>
    <KaraokeLine
      as="b"
      class="name mine"
      :text="person.name"
      skin="blue"
      :style="{ '--line-size': nameSizes[0] }"
    />
    <KaraokeLine
      as="b"
      class="name theirs"
      :text="partner.name"
      skin="pink"
      :style="{ '--line-size': nameSizes[1] }"
    />
  </ReportPage>
</template>

<style scoped>
.partner {
  background: var(--pink);
}

.half {
  position: absolute;
  inset: 0;
  background: var(--blue);
  clip-path: polygon(100% 30%, 100% 100%, 0 100%, 0 68%);
}

canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.partner :deep(.stage) {
  display: block;
}

.name {
  position: absolute;
}

.name.mine {
  left: 0;
  top: 1vh;
}

.name.theirs {
  right: 0;
  bottom: 1.5vh;
}

.microphones {
  position: absolute;
  left: 50%;
  top: 50%;
  width: min(88vw, 62vh);
  aspect-ratio: 1;
  translate: -50% -51%;
}

.microphone {
  position: absolute;
  left: 50%;
  top: 0;
  height: 100%;
  margin-left: -19.2%;
  overflow: visible;
}

.microphone.mine {
  rotate: -38deg;
}

.microphone.theirs {
  rotate: 38deg;
}

.together {
  left: 30%;
  top: 32%;
  width: 40%;
  font-size: clamp(40px, min(12vw, 8.4vh), 84px);
}

@media (prefers-reduced-motion: no-preference) {
  .microphone {
    animation: drop-in 0.5s cubic-bezier(0.2, 1.2, 0.4, 1) both;
  }

  .microphone.theirs {
    animation-delay: 0.12s;
  }

  .name.mine {
    animation: from-left 0.45s 0.2s both;
  }

  .name.theirs {
    animation: from-right 0.45s 0.32s both;
  }
}

@keyframes drop-in {
  from {
    transform: translateY(-120%);
  }
}

@keyframes from-left {
  from {
    opacity: 0;
    transform: translateX(-40px);
  }
}

@keyframes from-right {
  from {
    opacity: 0;
    transform: translateX(40px);
  }
}
</style>
