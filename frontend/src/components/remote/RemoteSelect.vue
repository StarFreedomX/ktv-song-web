<script setup lang="ts">
import { useId } from "vue";
import { ChevronDown } from "@lucide/vue";

defineProps<{
  label: string;
  value: string | number;
  disabled?: boolean;
}>();
defineEmits<{ change: [value: string] }>();
const selectId = useId();
</script>

<template>
  <div class="remote-setting-row remote-setting-row--select">
    <label :for="selectId" class="remote-setting-label">{{ label }}</label>
    <div class="remote-select">
      <select
        :id="selectId"
        :value="value"
        :disabled="disabled"
        @change="$emit('change', ($event.target as HTMLSelectElement).value)"
      >
        <slot />
      </select>
      <ChevronDown class="remote-select-chevron" aria-hidden="true" />
    </div>
  </div>
</template>
