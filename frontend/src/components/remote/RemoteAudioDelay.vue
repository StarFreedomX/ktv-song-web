<script setup lang="ts">
import { computed, onUnmounted, ref, useId, watch } from "vue";
import { Minus, Plus } from "@lucide/vue";
import ComfirmButton from "@/modals/components/ComfirmButton.vue";

const LIMIT = 5000;
const STEP = 50;
// 执行端重新加载歌曲后才会上报新值，期间不重复提交。
const APPLY_TIMEOUT = 6000;

const props = defineProps<{ value: number | null; disabled?: boolean }>();
const emit = defineEmits<{ apply: [milliseconds: number] }>();

const inputId = useId();
// 清空输入框时 v-model.number 给出空字符串。
const draft = ref<number | "">(props.value ?? 0);
const applying = ref<number | null>(null);
let applyTimer: ReturnType<typeof setTimeout> | undefined;

const valid = computed(
  () => Number.isInteger(draft.value) && Math.abs(Number(draft.value)) <= LIMIT,
);
const canApply = computed(
  () =>
    !props.disabled &&
    valid.value &&
    draft.value !== props.value &&
    draft.value !== applying.value,
);

function finishApplying() {
  clearTimeout(applyTimer);
  applying.value = null;
}

watch(
  () => props.value,
  (value) => {
    // 重新加载期间会短暂没有数值，保留用户填的内容。
    if (value === null) return;
    draft.value = value;
    finishApplying();
  },
);
onUnmounted(finishApplying);

function step(delta: number) {
  const next = Math.round(Number(draft.value)) + delta;
  draft.value = Math.min(LIMIT, Math.max(-LIMIT, next));
}
function apply() {
  if (!canApply.value) return;
  const milliseconds = Number(draft.value);
  finishApplying();
  applying.value = milliseconds;
  applyTimer = setTimeout(finishApplying, APPLY_TIMEOUT);
  emit("apply", milliseconds);
}
</script>

<template>
  <div class="remote-setting-row remote-setting-row--select">
    <label :for="inputId" class="remote-setting-label">声音偏移</label>
    <div class="remote-audio-delay">
      <ComfirmButton
        type="secondary"
        class="remote-step-button"
        :aria-label="`声音提前 ${STEP} 毫秒`"
        :disabled="disabled || Number(draft) <= -LIMIT"
        @click="step(-STEP)"
      >
        <Minus aria-hidden="true" />
      </ComfirmButton>
      <div class="remote-delay-field">
        <input
          :id="inputId"
          v-model.number="draft"
          type="number"
          :min="-LIMIT"
          :max="LIMIT"
          :disabled="disabled"
          :aria-invalid="!valid"
          @keydown.enter="apply"
        />
        <span>毫秒</span>
      </div>
      <ComfirmButton
        type="secondary"
        class="remote-step-button"
        :aria-label="`声音延后 ${STEP} 毫秒`"
        :disabled="disabled || Number(draft) >= LIMIT"
        @click="step(STEP)"
      >
        <Plus aria-hidden="true" />
      </ComfirmButton>
      <ComfirmButton
        class="remote-delay-apply"
        :disabled="!canApply"
        @click="apply"
      >
        应用
      </ComfirmButton>
    </div>
  </div>
</template>
