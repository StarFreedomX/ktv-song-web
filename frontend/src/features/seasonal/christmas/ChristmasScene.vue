<script setup lang="ts">
import TramCar from "./TramCar.vue";
import cat from "./art/cat.svg";
import rabbit from "./art/rabbit.svg";
import penguin from "./art/penguin.svg";

defineProps<{ roomCode: string }>();
</script>

<template>
  <div class="station" aria-hidden="true">
    <div class="platform">
      <TramCar :passengers="[cat, rabbit, penguin]" />
    </div>
  </div>
  <div class="bridge" aria-hidden="true"></div>
  <div class="village" aria-hidden="true">
    <div class="square">
      <img src="./art/kasumi.svg" alt="" />
      <img src="./art/haruka.svg" alt="" />
      <img src="./art/honoka.svg" alt="" />
    </div>
  </div>
</template>

<style scoped>
/* 两侧装饰和房间卡片共用网格，报错时也能随卡片高度调整。 */
.station,
.bridge,
.village {
  grid-column: 1;
  width: 100vw;
  pointer-events: none;
  overflow: hidden;
}

.station {
  grid-row: 1;
  /* 电车宽高比不参与网格的行高计算。 */
  contain: size;
  display: flex;
  align-items: end;
  background-color: light-dark(#6da8e4, #101332);
}

/* town.svg 上半幅是站台，下半幅是广场，两者各高 108 格。 */
.platform,
.square {
  background: url("./art/town.svg") center top / auto 200% repeat-x;
}

.platform {
  width: 100%;
  height: clamp(108px, 100%, min(66vw, 310px));
  display: flex;
  align-items: end;
  justify-content: center;
}

.platform svg {
  height: calc(100% * 36 / 108);
  translate: 0 calc(-100% * 3 / 36);
}

.bridge {
  grid-row: 2;
  background: url("./art/bridge.svg") center top repeat-x;
  mask-image: linear-gradient(#0006, transparent 38%);
}

.village {
  grid-row: 3;
  container-type: size;
  position: relative;
}

.square {
  /* 一格像素的显示尺寸同时受可用宽度和卡片下方的高度限制。 */
  --unit: min(0.55cqw, 1.14cqh, 2px);
  position: absolute;
  inset: auto 0 0;
  display: flex;
  align-items: end;
  justify-content: center;
  gap: calc(8 * var(--unit));
  height: calc(108 * var(--unit));
  background-position: center bottom;
}

.square img {
  width: calc(30 * var(--unit));
  aspect-ratio: 30 / 42;
  margin-bottom: calc(8 * var(--unit));
}

.square img:nth-child(2) {
  margin-bottom: calc(5 * var(--unit));
}
</style>
