<script setup lang="ts">
import { useId } from "vue";

defineProps<{ color: string }>();
const mesh = useId();
</script>

<template>
  <svg viewBox="0 0 200 520" aria-hidden="true">
    <pattern
      :id="mesh"
      width="17"
      height="17"
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(45)"
    >
      <rect width="17" height="17" fill="#cfc4e2" />
      <path d="M0 0h17M0 0v17" stroke="#7d6b9c" stroke-width="6" />
    </pattern>
    <g fill="#fff" stroke="#fff" stroke-width="24" stroke-linejoin="round">
      <circle cx="100" cy="92" r="80" />
      <path d="M34 142h132l-8 40-20 300q-2 24-38 24t-38-24L42 182z" />
    </g>
    <circle cx="100" cy="92" r="80" :fill="`url(#${mesh})`" />
    <path
      d="M52 44a66 66 0 0 1 40-20"
      fill="none"
      stroke="#fff"
      stroke-width="11"
      stroke-linecap="round"
    />
    <path d="M42 182h116l-20 300q-2 24-38 24t-38-24z" :fill="color" />
    <path d="M58 200h19l14 286q-14-2-16-16z" fill="#fff" opacity=".35" />
    <rect x="30" y="140" width="140" height="44" rx="12" fill="#1c0a2b" />
    <rect x="86" y="232" width="28" height="58" rx="14" fill="#1c0a2b" />
    <rect x="91" y="237" width="18" height="24" rx="9" fill="#ffdf2b" />
  </svg>
</template>
