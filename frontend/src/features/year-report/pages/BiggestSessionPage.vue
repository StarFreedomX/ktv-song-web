<script setup lang="ts">
import { computed } from "vue";
import BigNumber from "../components/BigNumber.vue";
import LightSticks from "../components/LightSticks.vue";
import ReportPage from "../components/ReportPage.vue";
import { formatDay } from "../format";
import { personColor } from "../palette";
import type { PersonReport } from "../types";

const props = defineProps<{
  person: PersonReport;
  session: NonNullable<PersonReport["biggest"]>;
}>();

/** 今年只来过一场时，说的是大家一共点了多少。 */
const isOnlySession = computed(() => props.person.sessions.length === 1);
const singers = computed(() => [
  props.person.name,
  ...props.session.companions,
]);
const lines = computed(() => {
  const { date, total, companions } = props.session;
  const day = formatDay(date);
  if (isOnlySession.value)
    return [
      `${day}，你和 ${companions.length} 个人一起唱`,
      `大家一共点了 ${total} 首歌`,
    ];
  return [
    `${day}是你点歌最多的一场`,
    companions.length
      ? `那一场有 ${singers.value.length} 个人点歌`
      : "那一场只有你一个人点歌",
  ];
});
</script>

<template>
  <ReportPage class="biggest" skin="chorus" :lines>
    <template #art>
      <div class="spotlight"></div>
      <LightSticks :count="singers.length" />
    </template>
    <BigNumber
      class="songs"
      :value="isOnlySession ? session.total : session.songs"
      unit="首"
      :max-width="78"
      :max-height="22"
    />
    <div v-if="session.companions.length" class="names">
      <span
        v-for="(name, i) in singers"
        :key="name"
        :style="{ background: personColor(i), '--i': i }"
        >{{ name }}</span
      >
    </div>
  </ReportPage>
</template>

<style scoped>
.biggest {
  background: var(--night);
}

.spotlight {
  position: absolute;
  left: 50%;
  top: 30%;
  width: 135vmin;
  height: 135vmin;
  translate: -50% -50%;
  border-radius: 50%;
  background: radial-gradient(
    circle closest-side,
    #48209a 66%,
    #2c1163 calc(66% + 1px)
  );
}

.biggest :deep(.stage) {
  justify-content: flex-start;
  padding-top: 1.5vh;
  text-align: center;
}

.names {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 7px 8px;
  max-width: 780px;
  margin: clamp(14px, 2.6vh, 26px) auto 0;
}

.names span {
  max-width: 100%;
  padding: 0.22em 0.6em;
  border-radius: 7px;
  color: var(--ink);
  font-size: clamp(14px, 3.8vw, 19px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-height: 700px) {
  .names span {
    font-size: 13px;
  }
}

@media (min-width: 800px) {
  .songs {
    font-size: min(20vw, 24vh) !important;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .names span {
    animation: year-pop 0.35s calc(0.35s + var(--i) * 45ms)
      cubic-bezier(0.2, 1.6, 0.4, 1) both;
  }
}
</style>
