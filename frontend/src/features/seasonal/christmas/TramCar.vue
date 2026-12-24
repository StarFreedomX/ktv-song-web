<script setup lang="ts">
import tram from "./art/tram.svg";

defineProps<{ passengers: (string | undefined)[] }>();
</script>

<template>
  <svg viewBox="0 0 94 36" aria-hidden="true" shape-rendering="crispEdges">
    <image :href="tram" width="94" height="36" />
    <!-- 靠近车头的是当前点歌人，后面两扇窗依次对应待唱前两首。 -->
    <template v-for="(src, i) in passengers" :key="i">
      <image
        v-if="src"
        :href="src"
        :x="53 - 15 * i"
        y="13"
        width="11"
        height="11"
      />
    </template>
  </svg>
</template>
