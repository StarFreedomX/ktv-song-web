<script setup lang="ts">
import { haruka, honoka, kasumi } from "./performers";
import YearSign from "./YearSign.vue";

defineProps<{ roomCode: string }>();
</script>

<template>
  <div class="night" aria-hidden="true">
    <div class="skyline"></div>
    <i class="burst"></i>
    <i class="burst"></i>
    <div class="audience"></div>
  </div>

  <YearSign />

  <div class="band" aria-hidden="true">
    <div class="speaker"></div>
    <div class="player guitar">
      <img :src="kasumi" alt="" />
    </div>
    <div class="player singer">
      <img :src="haruka" alt="" />
      <i v-if="roomCode" :key="roomCode" class="note"></i>
    </div>
    <div class="player keys">
      <img :src="honoka" alt="" />
    </div>
    <div class="speaker"></div>
    <div class="lamps">
      <i v-for="i in 10" :key="i" :class="{ lit: i <= roomCode.length }"></i>
    </div>
  </div>
</template>

<style scoped>
.night,
.band {
  image-rendering: pixelated;
  pointer-events: none;
}

.night {
  position: absolute;
  inset: 0;
  left: 50%;
  width: 100vw;
  translate: -50%;
  overflow: hidden;
  background:
    url("./art/stars.svg") center top / 600px 360px,
    linear-gradient(
      light-dark(#364c9d, #13112e),
      light-dark(#926acb, #332264) 44%,
      light-dark(#ff96ad, #9d4a95) 72%,
      light-dark(#ffc085, #fc8588)
    );
}

.skyline,
.audience {
  position: absolute;
  inset: auto 0 0;
}
.skyline {
  height: clamp(250px, 41dvh, 470px);
  background: url("./art/city.svg") center bottom / auto 100% repeat-x;
}
.audience {
  height: clamp(54px, 13dvh, 154px);
  background: url("./art/fans.svg") center top / auto 200% repeat-x;
}

.burst {
  position: absolute;
  top: 8%;
  left: max(-4vw, 50% - 580px);
  width: clamp(132px, 26vw, 320px);
  aspect-ratio: 1;
  background: url("./art/firework.svg") 60% 0 / 600% 100%;
}

.burst + .burst {
  left: auto;
  top: 14%;
  right: max(-4vw, 50% - 580px);
  filter: hue-rotate(-95deg);
}

.band {
  grid-row: 3;
  position: relative;
  display: flex;
  align-items: end;
  justify-content: space-between;
  padding: 0 2% 16px;
  width: 100%;
}

.speaker {
  width: 14%;
  aspect-ratio: 20/34;
  background: url("./art/speaker.svg") center / contain;
}

.player {
  position: relative;
  width: 23%;
  aspect-ratio: 30/42;
}
.player img {
  display: block;
  width: 100%;
}
.player::after {
  content: "";
  position: absolute;
  inset: 0;
  background-size: 200% 100%;
}
.guitar::after {
  background-image: url("./art/guitar.svg");
}
.keys::after {
  background-image: url("./art/keys.svg");
}
.singer {
  width: 26%;
}
.singer::after {
  background: url("./art/mic.svg") center / 100% 100%;
}
.note {
  position: absolute;
  right: -4%;
  top: 3%;
  width: 22%;
  aspect-ratio: 10/11;
  background: url("./art/note.svg") center / contain;
}
.lamps {
  position: absolute;
  inset: auto -4px 0;
  height: 16px;
  background: #24193c;
  padding: 4px 8px;
  display: flex;
  gap: 5px;
}
.lamps i {
  flex: 1;
  background: #584681;
  border-bottom: 3px solid #403368;
}
.lamps .lit {
  background: #91fff3;
  border-color: #47bed8;
  box-shadow: 0 0 8px #51ffe88c;
}

@media (max-width: 850px) {
  .burst,
  .burst + .burst {
    top: 0;
    width: min(34vw, 17dvh);
  }
}

@media (prefers-reduced-motion: no-preference) {
  .guitar::after,
  .keys::after {
    animation: perform 800ms steps(1) infinite;
  }
  .keys::after {
    animation-delay: -400ms;
  }
  .audience {
    animation: cheer 800ms steps(1) infinite;
  }
  .note {
    animation: sing 620ms steps(7) forwards;
  }
  .burst {
    animation: burst 3.2s steps(1) -0.8s infinite;
  }
  .burst + .burst {
    animation-delay: -2.4s;
  }
}
@keyframes perform {
  50% {
    background-position-x: 100%;
  }
}
@keyframes cheer {
  50% {
    background-position-y: 100%;
  }
}
@keyframes sing {
  to {
    transform: translate(70%, -150%);
    opacity: 0;
  }
}
@keyframes burst {
  0% {
    background-position-x: 0;
  }
  4% {
    background-position-x: 20%;
  }
  9% {
    background-position-x: 40%;
  }
  15% {
    background-position-x: 60%;
  }
  28% {
    background-position-x: 80%;
  }
  38% {
    background-position-x: 100%;
  }
  47% {
    opacity: 0;
  }
}
</style>
