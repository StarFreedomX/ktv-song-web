<script setup lang="ts">
import type { PropType } from "vue";
import type { RemoteQualityGroup } from "@/types/remote";
import ControlPanel from "@/components/remote/ControlPanel.vue";
import RemoteSelect from "@/components/remote/RemoteSelect.vue";

defineProps({
  quality: { type: String, default: "" },
  // 与播放页一致：按取源方式分组，组内是具体档位。
  qualityGroups: {
    type: Array as PropType<RemoteQualityGroup[]>,
    default: () => [],
  },
  disabled: Boolean,
});
defineEmits<{ "quality-change": [value: string] }>();
</script>

<template>
  <ControlPanel>
    <RemoteSelect
      label="清晰度"
      :value="quality"
      :disabled="disabled || !qualityGroups.length"
      @change="$emit('quality-change', $event)"
    >
      <option value="" disabled>
        {{ qualityGroups.length ? "选择清晰度" : "暂无清晰度" }}
      </option>
      <template v-for="group in qualityGroups" :key="group.format">
        <optgroup v-if="group.label" :label="group.label">
          <option
            v-for="option in group.options"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </option>
        </optgroup>
        <template v-else>
          <option
            v-for="option in group.options"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </option>
        </template>
      </template>
    </RemoteSelect>
    <slot />
  </ControlPanel>
</template>
