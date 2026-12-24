<script setup lang="ts">
import {
  nextTick,
  onBeforeUnmount,
  onMounted,
  onUnmounted,
  ref,
  shallowRef,
  useTemplateRef,
} from "vue";
import AdmissionTicket from "@/features/year-report/components/AdmissionTicket.vue";
import { loadFonts, NUMERIC, SANS } from "@/features/year-report/lettering";
import CoverPage from "@/features/year-report/pages/CoverPage.vue";
import ReportPages from "@/features/year-report/ReportPages.vue";
import type { PersonReport, SiteReport } from "@/features/year-report/types";
import { provideDeck } from "@/features/year-report/useDeck";
import {
  fetchCoverWall,
  fetchPersonReport,
  fetchSiteReport,
  OPENS_TEXT,
  REPORT_YEAR,
} from "@/features/year-report/yearReportApi";
import { syncThemeColor } from "@/theme";

const title = `${REPORT_YEAR} 年度总结`;
const deck = useTemplateRef<HTMLElement>("deck");
const cover = useTemplateRef<InstanceType<typeof CoverPage>>("cover");
const wall = shallowRef<string[]>([]);
const site = shallowRef<SiteReport>();
const person = shallowRef<PersonReport>();
const started = ref(false);
const fontsReady = ref(false);
const busy = ref(false);
const checking = ref(false);
const error = ref("");
/** 换人或窗口宽度变化时重建所有页面。 */
const layout = ref(0);
const { getPosition, playVisible } = provideDeck(deck, fontsReady);

async function loadSite() {
  site.value ??= await fetchSiteReport();
  return site.value;
}

onMounted(async () => {
  syncThemeColor();
  // 封面墙不是必需的，读不到就只有底色
  fetchCoverWall().then(
    (covers) => (wall.value = covers),
    () => {},
  );
  await loadFonts(`${title}karalive昵称查看${OPENS_TEXT}`);
  started.value = true;
  await nextTick();
  playVisible();
});
onUnmounted(syncThemeColor);

async function open(name: string) {
  if (busy.value || checking.value) return;
  if (!name.trim()) {
    error.value = "先填昵称";
    cover.value?.focus();
    return;
  }
  busy.value = true;
  error.value = "";
  try {
    const [report] = await Promise.all([fetchPersonReport(name), loadSite()]);
    fontsReady.value = false;
    person.value = report;
    layout.value++;
    // 先把页面放进来，再按上面实际出现的字加载字体
    await nextTick();
    await loadFonts(deck.value?.textContent ?? "");
    fontsReady.value = true;
    await nextTick();
    checking.value = true;
  } catch (err) {
    error.value =
      err instanceof Error ? err.message : "服务暂不可用，请稍后重试";
  } finally {
    busy.value = false;
  }
  if (error.value) {
    await nextTick();
    cover.value?.focus();
  }
}

// 入场券只在查看时出现，回翻不再检票。印章淡出时让第一张小票开始打印。
function enter() {
  deck.value?.children[1]?.scrollIntoView({ behavior: "instant" });
}

async function closeTicket(admitted: boolean) {
  checking.value = false;
  if (admitted) return;
  person.value = undefined;
  fontsReady.value = false;
  await nextTick();
  cover.value?.select();
}

function restart() {
  deck.value?.firstElementChild?.scrollIntoView();
  cover.value?.select();
}

let lastWidth = innerWidth;
async function onResize() {
  // 手机地址栏收起只改变高度，不用重排
  if (Math.abs(innerWidth - lastWidth) < 40 || !deck.value) return;
  lastWidth = innerWidth;
  if (!person.value) return;
  const index = Math.round(getPosition(deck.value));
  layout.value++;
  await nextTick();
  deck.value.children[index]?.scrollIntoView();
  playVisible();
}
addEventListener("resize", onResize);
onBeforeUnmount(() => removeEventListener("resize", onResize));
</script>

<template>
  <main
    ref="deck"
    :class="['year-report', { busy: busy || checking }]"
    :inert="busy"
    :style="{ '--sans': SANS, '--num': NUMERIC }"
  >
    <template v-if="started">
      <CoverPage
        ref="cover"
        v-slot="{ rows }"
        :title
        :wall
        :busy
        :error
        @open="open"
        @clear-error="error = ''"
      >
        <AdmissionTicket
          v-if="checking && person"
          :name="person.name"
          :title
          :rows
          @enter="enter"
          @close="closeTicket"
        />
      </CoverPage>
      <ReportPages
        v-if="person && site"
        :key="layout"
        :person
        :site
        @restart="restart"
      />
    </template>
  </main>
</template>

<style>
/* 只在年度总结里生效：去掉站点的页边距，整页由 .year-report 自己滚动 */
html:has(.year-report),
html:has(.year-report) body {
  height: 100%;
  min-height: 0;
  padding: 0;
  background-color: #ff3377;
}

/* 页面配色固定，深色模式下站点按钮也用浅色 */
:root:has(.year-report) {
  color-scheme: light;
}

.year-report {
  --pink: #ff3377;
  --blue: #2f6bff;
  --yellow: #ffdf2b;
  --mint: #17cdb0;
  --night: #1a0b33;
  --ink: #1c0a2b;
  --page-top: max(40px, calc(env(safe-area-inset-top) + 16px));
  position: fixed;
  inset: 0;
  height: 100vh;
  height: 100dvh;
  overflow-y: auto;
  scroll-snap-type: y mandatory;
  scrollbar-width: none;
  color: #fff;
  font-family: var(--sans);
  font-weight: 900;
  line-height: normal;
  -webkit-font-smoothing: antialiased;
}

.year-report::-webkit-scrollbar {
  display: none;
}

.year-report.busy {
  overflow-y: hidden;
}

.report-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 58px;
  padding-inline: 26px;
  font-size: 19px;
  white-space: nowrap;
}

.report-button:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 3px;
}

/* 几页共用的动画 */
@keyframes year-pop {
  from {
    opacity: 0;
    transform: scale(0.2);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@keyframes year-rise {
  from {
    opacity: 0;
    transform: translateY(26px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@keyframes year-bob {
  to {
    transform: translateY(-10px) rotate(2deg);
  }
}
</style>
