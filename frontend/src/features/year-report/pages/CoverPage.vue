<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  ref,
  shallowRef,
  useTemplateRef,
} from "vue";
import { useRoomSettings } from "@/features/room/useRoomSettings";
import ComfirmButton from "@/modals/components/ComfirmButton.vue";
import CoverWall from "../components/CoverWall.vue";
import KaraliveMark from "../components/KaraliveMark.vue";
import KaraokeLine from "../components/KaraokeLine.vue";
import ReportPage from "../components/ReportPage.vue";
import { isReportOpen, OPENS_TEXT } from "../yearReportApi";

const props = defineProps<{
  title: string;
  wall: string[];
  busy: boolean;
  error: string;
}>();
const emit = defineEmits<{ open: [name: string]; clearError: [] }>();

const name = ref(useRoomSettings().value.nickname);
const input = useTemplateRef<HTMLInputElement>("input");
const rows = shallowRef<HTMLCanvasElement[]>([]);
const tiles = computed(() => props.wall.map((cover) => ({ cover })));

// 停在这页时，到点自动能查看
const opened = ref(false);
let openTimer: ReturnType<typeof setTimeout>;
function checkOpen() {
  opened.value = isReportOpen();
  if (!opened.value) openTimer = setTimeout(checkOpen, 1000);
}
checkOpen();
onBeforeUnmount(() => clearTimeout(openTimer));

function submit() {
  input.value?.blur();
  emit("open", name.value);
}

defineExpose({
  focus: () => input.value?.focus(),
  select: () => input.value?.select(),
});
</script>

<template>
  <ReportPage class="cover-page">
    <template #art>
      <CoverWall :tiles light="#ff86ae" dark="#a80c4a" @ready="rows = $event" />
    </template>
    <template #front><slot :rows /></template>
    <div class="logo"><KaraliveMark />karalive</div>
    <div class="title">
      <KaraokeLine as="h1" :text="title" skin="violet" :delay="0.5" />
    </div>
    <template #footer>
      <form @submit.prevent="submit">
        <div class="fields">
          <label>
            <span class="sr-only">昵称</span>
            <input
              ref="input"
              v-model="name"
              maxlength="40"
              autocomplete="off"
              enterkeyhint="go"
              @input="emit('clearError')"
            />
          </label>
          <ComfirmButton
            native-type="submit"
            class="report-button"
            :disabled="busy || !opened"
            :aria-busy="busy"
          >
            查看
          </ComfirmButton>
          <p v-if="error" class="note" role="alert">{{ error }}</p>
          <p v-else-if="!opened" class="note">{{ OPENS_TEXT }}</p>
        </div>
      </form>
    </template>
  </ReportPage>
</template>

<style scoped>
.cover-page {
  background: var(--pink);
}

.cover-page :deep(.art)::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgb(255 51 119 / 0%) 0,
    rgb(255 51 119 / 12%) 48%,
    var(--pink) 80%
  );
}

.cover-page :deep(.stage) {
  justify-content: flex-end;
  padding-bottom: 22px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 10px;
  font-size: 23px;
  letter-spacing: -0.01em;
}

.logo svg {
  height: 36px;
  fill: var(--yellow);
  overflow: visible;
}

.title {
  font-size: clamp(40px, 12.6vw, 84px);
}

form {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 1120px;
  margin-inline: auto;
}

.fields {
  position: relative;
  display: flex;
  gap: 10px;
  max-width: 480px;
}

label {
  flex: 1;
  min-width: 0;
}

input {
  width: 100%;
  height: 58px;
  border-radius: 14px;
  padding: 0 18px;
  background: #fff;
  color: var(--ink);
  font-size: 20px;
  box-shadow: inset 0 4px 0 #ecd5df;
}

input:focus-visible {
  outline: 4px solid var(--ink);
  outline-offset: 0;
}

/* 粉色页面上，粉色按钮不显眼 */
.fields .report-button {
  --primary-bg: var(--yellow);
  --primary-text: var(--ink);
}

.note {
  position: absolute;
  top: calc(100% + 10px);
  left: 4px;
  font-size: 16px;
}

@media (min-width: 800px) {
  .cover-page :deep(.stage) {
    padding-bottom: 30px;
  }
}
</style>
