<script setup lang="ts">
defineProps<{ href: string }>();
</script>

<template>
  <a
    class="song-title-link"
    :href="href"
    :target="href.startsWith('bilibili:') ? undefined : '_blank'"
    rel="noopener noreferrer"
  >
    <slot />
  </a>
</template>

<style scoped>
.song-title-link {
  text-decoration: none;
}

.song-title-link:focus-visible,
.song-title-link:active {
  color: var(--brand-text);
}

@media (hover: hover) {
  .song-title-link:hover {
    color: var(--brand-text);
  }
}
</style>
