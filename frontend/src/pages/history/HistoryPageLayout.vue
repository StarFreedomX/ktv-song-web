<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";

withDefaults(
  defineProps<{
    wide?: boolean;
    busy?: boolean;
    backTo?: RouteLocationRaw;
    backLabel?: string;
    title?: string;
  }>(),
  { busy: undefined },
);
</script>

<template>
  <main class="min-h-screen p-4 sm:p-8">
    <div
      class="page-surface mx-auto p-5 sm:p-8"
      :class="wide ? 'max-w-3xl' : 'max-w-2xl'"
      :aria-busy="busy"
    >
      <RouterLink v-if="backTo" :to="backTo" class="page-link"
        >← {{ backLabel }}</RouterLink
      >
      <template v-if="title">
        <h1 class="text-2xl sm:text-3xl font-black text-(--text-heading) mt-5">
          {{ title }}
        </h1>
        <div class="h-1 w-14 bg-(--brand-color) rounded-full mt-3"></div>
      </template>
      <slot />
    </div>
  </main>
</template>
