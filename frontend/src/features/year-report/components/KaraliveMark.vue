<script setup lang="ts">
import { MARK_STAR, MARK_STROKE } from "../mark";
</script>

<template>
  <svg viewBox="0 0 44 101" aria-hidden="true">
    <path :d="MARK_STROKE" />
    <path :d="MARK_STAR" />
  </svg>
</template>
