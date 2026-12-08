<script setup lang="ts">
import type { Component } from "vue";

withDefaults(
  defineProps<{
    icon: Component;
    label: string;
    tone?: "brand" | "warning" | "danger";
    pressed?: boolean;
  }>(),
  { tone: "brand", pressed: undefined },
);
</script>

<template>
  <button
    type="button"
    class="song-card-action"
    :title="label"
    :aria-label="label"
    :aria-pressed="pressed"
    :data-tone="tone"
  >
    <component :is="icon" :size="18" :stroke-width="2" aria-hidden="true" />
  </button>
</template>

<style scoped>
@reference "tailwindcss";

.song-card-action {
  @apply p-1.5 transition-all;
  color: var(--text-muted);
}

.song-card-action:hover {
  color: var(--brand-text);
}

.song-card-action[data-tone="warning"]:hover {
  @apply text-(--warning-text);
}

.song-card-action[data-tone="danger"]:hover,
.song-card-action[aria-pressed="true"] {
  @apply text-(--danger-text);
}

.song-card-action[aria-pressed="false"]:hover {
  @apply text-(--danger-text);
}
</style>
