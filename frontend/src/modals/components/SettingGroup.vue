<template>
  <section>
    <h3 v-if="title" class="group-title">{{ title }}</h3>
    <div class="group-body">
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
defineProps<{ title?: string }>();
</script>

<style scoped>
@reference "tailwindcss";

.group-title {
  @apply mb-1.5 px-1 text-xs font-bold;
  color: var(--text-sub);
}

.group-body {
  @apply overflow-hidden rounded-xl divide-y divide-(--border-base);
  background-color: var(--surface-group);
}
</style>
