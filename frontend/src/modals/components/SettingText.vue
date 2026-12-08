<template>
  <div class="setting-text-row">
    <span class="setting-text-title">{{ title }}</span>

    <TextField
      v-if="isEditing"
      ref="inputRef"
      v-model="editValue"
      class="flex-1 bg-(--surface-card) dark:bg-(--surface-sunken) px-3 py-1"
      @blur="handleBlur"
      @keyup.enter="inputRef?.blur()"
    />

    <template v-else>
      <span class="setting-text-value" :class="{ 'is-empty': !modelValue }">
        <slot>{{ modelValue || "未设置" }}</slot>
      </span>
      <button v-if="actionText" @click="startEdit" class="setting-text-action">
        {{ actionText }}
      </button>
    </template>
  </div>
</template>

<script setup lang="ts">
import TextField, { type TextFieldHandle } from "@/components/TextField.vue";
import { ref, nextTick } from "vue";

const props = defineProps({
  title: String,
  modelValue: { type: String, required: true },
  actionText: String,
});
const emit = defineEmits<{ "update:modelValue": [value: string] }>();

const isEditing = ref(false);
const editValue = ref("");
const inputRef = ref<TextFieldHandle | null>(null);

const startEdit = () => {
  editValue.value = props.modelValue;
  isEditing.value = true;
  nextTick(() => {
    inputRef.value?.focus();
  });
};

const handleBlur = () => {
  isEditing.value = false;
  if (editValue.value !== props.modelValue) {
    emit("update:modelValue", editValue.value);
  }
};
</script>

<style scoped>
@reference "tailwindcss";

.setting-text-row {
  /* === 1. 颜色变量 === */
  --st-title-color: var(--text-main); /* 标题文字颜色 */
  --st-action-color: var(--brand-text); /* 操作按钮颜色 */
  --st-value-color: var(--text-secondary); /* 展示值文字颜色 */

  @apply flex min-h-13 items-center gap-3 px-3.5 py-3;
}

.setting-text-title {
  @apply shrink-0 text-sm font-bold;
  color: var(--st-title-color);
}

.setting-text-value {
  @apply min-w-0 flex-1 truncate text-right text-sm font-medium;
  color: var(--st-value-color);
}

.setting-text-value.is-empty {
  color: var(--text-sub);
}

.setting-text-action {
  @apply shrink-0 text-xs font-bold hover:underline;
  color: var(--st-action-color);
}
</style>
