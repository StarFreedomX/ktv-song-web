<script setup lang="ts">
import { computed } from "vue";
import { seasonalDecorations } from "@/features/seasonal/seasonalTheme";

const props = defineProps<{ name?: string }>();
const avatar = computed(() =>
  props.name ? seasonalDecorations.value?.avatar?.(props.name) : undefined,
);
</script>

<template>
  <span>
    <img v-if="avatar" :src="avatar" alt="" width="13" height="13" />
    {{ name || "SYSTEM" }}
  </span>
</template>
