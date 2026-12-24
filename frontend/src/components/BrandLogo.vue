<script setup lang="ts">
withDefaults(defineProps<{ as?: "h1" | "div" }>(), { as: "div" });
</script>

<template>
  <div class="inline-block relative">
    <img
      src="/exclamation.svg"
      class="absolute -left-9 top-2 w-10 h-10 object-contain"
      alt=""
    />
    <component
      :is="as"
      class="brand-logo-name text-3xl font-black text-(--text-heading) mb-1"
      >karalive</component
    >
    <div
      class="brand-logo-line h-1 w-full bg-(--brand-color) rounded-full"
    ></div>
  </div>
</template>
