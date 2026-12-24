<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import { drawTicket } from "../canvas/ticket";
import { prefersReducedMotion } from "../motion";
import KaraliveMark from "./KaraliveMark.vue";
import TicketStub from "./TicketStub.vue";

const props = defineProps<{
  name: string;
  title: string;
  rows: HTMLCanvasElement[];
}>();
const emit = defineEmits<{
  enter: [];
  close: [admitted: boolean];
}>();

const dialog = useTemplateRef<HTMLDialogElement>("dialog");
const poster = useTemplateRef<HTMLCanvasElement>("poster");
const backdrop = useTemplateRef<HTMLCanvasElement>("backdrop");
const stub = useTemplateRef<InstanceType<typeof TicketStub>>("stub");
const admitted = ref(false);
const leaving = ref(false);
let timer: ReturnType<typeof setTimeout>;

function render() {
  drawTicket(poster.value!, backdrop.value!, props.rows);
}

onMounted(() => {
  dialog.value!.showModal();
  render();
  addEventListener("resize", render);
});
watch(() => props.rows, render, { flush: "post" });
onBeforeUnmount(() => {
  clearTimeout(timer);
  removeEventListener("resize", render);
  dialog.value?.close();
});

function admit() {
  admitted.value = true;
  const reduced = prefersReducedMotion();
  timer = setTimeout(
    () => {
      leaving.value = true;
      emit("enter");
      timer = setTimeout(() => emit("close", true), reduced ? 0 : 240);
    },
    reduced ? 500 : 910,
  );
}

function changeName() {
  if (!admitted.value) emit("close", false);
}

function onKeydown(event: KeyboardEvent) {
  // 按钮用原生键盘操作。刚打开时焦点在标题，直接回车也能入场。
  if (event.target instanceof HTMLButtonElement) return;
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  if (!event.repeat) stub.value?.admit();
}
</script>

<template>
  <dialog
    ref="dialog"
    aria-label="年度总结入场券"
    :class="{ leaving }"
    @cancel.prevent="changeName"
    @keydown.stop="onKeydown"
  >
    <canvas ref="backdrop" class="backdrop" aria-hidden="true"></canvas>
    <div class="ticket">
      <header>
        <canvas
          ref="poster"
          width="750"
          height="415"
          aria-hidden="true"
        ></canvas>
        <div class="headline">
          <span class="brand"><KaraliveMark />karalive</span>
          <b>入场券</b>
        </div>
        <h2 tabindex="-1" autofocus>{{ title }}</h2>
      </header>
      <div class="line"></div>
      <TicketStub ref="stub" :name @admit="admit" />
      <button v-if="!admitted" type="button" class="again" @click="changeName">
        换个昵称
      </button>
    </div>
  </dialog>
</template>

<style scoped>
dialog {
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  padding: 0;
  margin: 0;
  overflow: hidden;
  overscroll-behavior: none;
  color: #fff;
  background:
    radial-gradient(ellipse 82% 76% at 84% 96%, #4543da99, transparent),
    radial-gradient(ellipse 85% 75% at 12% 4%, #bf327785, transparent),
    linear-gradient(140deg, #3e1a6b, #1c0e46 60%, #271450);
}
dialog[open] {
  display: grid;
  place-items: center;
}
dialog::backdrop {
  background: transparent;
}
.backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0.83;
}

.ticket {
  position: relative;
  width: min(89vw, 64dvh, 428px);
  container-type: inline-size;
  filter: drop-shadow(0 22px 30px #0d053e5c);
  margin-bottom: 5dvh;
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
}
header {
  position: relative;
  isolation: isolate;
  border-radius: 5cqw 5cqw 0 0;
  overflow: hidden;
  background: linear-gradient(113deg, #6c0f65, #c6176b 53%, #ff6184);
  padding: 6.5cqw 7.4cqw 10cqw;
  mask:
    radial-gradient(3.1cqw at left bottom, transparent 96%, black 100%) left/51%
      100% no-repeat,
    radial-gradient(3.1cqw at right bottom, transparent 96%, black 100%)
      right/51% 100% no-repeat;
}
header canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: -2;
  opacity: 0.68;
  mix-blend-mode: multiply;
}
header::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background:
    linear-gradient(138deg, #80003420, #f02b7300 48%, #fd225758 72%),
    linear-gradient(124deg, transparent 44%, #fff2 45%, transparent 69%),
    repeating-linear-gradient(-25deg, transparent 0 7cqw, #ffb9df2b 7cqw 14cqw);
}
header::after {
  content: "";
  position: absolute;
  inset: auto 0 0;
  height: 1.4cqw;
  background: linear-gradient(
    95deg,
    #87eeff,
    #b8b4ff,
    #feb6cc,
    #fff2a1,
    #6df3cc,
    #acbbff,
    #fff3f7,
    #9aeaee
  );
}
.headline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 4.3cqw;
  letter-spacing: 0.06em;
}
.brand {
  display: flex;
  align-items: center;
  gap: 1.2cqw;
  font-family: var(--num);
  font-size: 5.5cqw;
  font-weight: 400;
  letter-spacing: -0.045em;
  line-height: 1;
}
.brand svg {
  height: 1.7em;
  fill: var(--yellow);
}
h2 {
  margin-top: 11.5cqw;
  font-size: 12.6cqw;
  letter-spacing: -0.05em;
  line-height: 1.1;
  white-space: nowrap;
  text-shadow: 0 0.6cqw 0 #b8105755;
  outline: none;
}
.line {
  height: 2px;
  margin-inline: 3.1cqw;
  background: repeating-linear-gradient(
    90deg,
    #ff7da7 0 2cqw,
    #fff 2cqw 3.3cqw
  );
}
.again {
  position: absolute;
  left: 50%;
  top: calc(100% + 3.6cqw);
  translate: -50% 0;
  width: max-content;
  font-size: 15px;
  font-weight: 650;
  padding: 10px 18px;
  cursor: pointer;
}
.again:focus-visible {
  outline-color: #fff;
}
@media (max-height: 550px) {
  .ticket {
    width: min(78vw, 62dvh);
    margin-bottom: 7dvh;
  }
  .again {
    top: 100%;
    font-size: 13px;
  }
}
@media (prefers-reduced-motion: no-preference) {
  dialog[open] .ticket {
    animation: year-rise 0.32s cubic-bezier(0.21, 0.79, 0.29, 1.1) both;
  }
  dialog.leaving {
    transition: opacity 0.24s;
    opacity: 0;
  }
}
</style>
