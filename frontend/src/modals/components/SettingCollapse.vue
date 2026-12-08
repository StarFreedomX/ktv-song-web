<template>
  <div class="collapse-container">
    <button
      type="button"
      class="collapse-header"
      :aria-expanded="isExpanded"
      @click="isExpanded = !isExpanded"
    >
      <span class="collapse-title">{{ title }}</span>
      <ChevronDown
        class="collapse-icon"
        :class="{ 'is-active': isExpanded }"
        :stroke-width="2.5"
        aria-hidden="true"
      />
    </button>

    <transition
      @before-enter="(el) => ((el as HTMLElement).style.height = '0')"
      @enter="
        (el) => ((el as HTMLElement).style.height = el.scrollHeight + 'px')
      "
      @after-enter="(el) => ((el as HTMLElement).style.height = 'auto')"
      @before-leave="
        (el) => ((el as HTMLElement).style.height = el.scrollHeight + 'px')
      "
      @leave="(el) => ((el as HTMLElement).style.height = '0')"
    >
      <div v-show="isExpanded" class="collapse-content">
        <SettingGroup class="collapse-inner">
          <slot />
        </SettingGroup>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ChevronDown } from "@lucide/vue";
import { ref } from "vue";
import SettingGroup from "./SettingGroup.vue";
defineProps<{ title?: string }>();
const isExpanded = ref(false);
</script>

<style scoped>
@reference "tailwindcss";

.collapse-container {
  /* === 局部样式变量 === */
  --title-color: var(--text-sub); /* 标题文字颜色 */
  --icon-color: var(--text-sub); /* 箭头图标颜色 */
}

.collapse-header {
  @apply flex w-full items-center gap-1 px-1 py-1 cursor-pointer select-none transition-opacity active:opacity-60;
}

.collapse-title {
  @apply text-xs font-bold;
  color: var(--title-color);
}

.collapse-icon {
  @apply w-4 h-4 transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)];
  color: var(--icon-color);
}

.collapse-icon.is-active {
  @apply rotate-180;
  color: var(--brand-text); /* 展开时箭头变色 */
}

/* 内容区域过渡 */
.collapse-content {
  @apply overflow-hidden transition-[height] duration-500 ease-[cubic-bezier(0.3,0,0,1)];
}

.collapse-inner {
  @apply pt-1;
}
</style>
