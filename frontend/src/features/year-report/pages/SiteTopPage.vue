<script setup lang="ts">
import ReportPage from "../components/ReportPage.vue";
import SongCover from "../components/SongCover.vue";
import type { SiteReport } from "../types";

defineProps<{ site: SiteReport }>();
</script>

<template>
  <ReportPage
    class="site-top"
    skin="orange"
    :lines="['今年大家点得最多的歌', `是《${site.top[0].title}》`]"
  >
    <template #art><div class="stripes"></div></template>
    <ol>
      <li
        v-for="(song, i) in site.top"
        :key="song.title"
        :style="{ '--share': song.count / site.top[0].count, '--i': i }"
      >
        <span class="rank">{{ i + 1 }}</span>
        <SongCover class="photo" :song :large="i === 0" />
        <p>
          <span>{{ song.title }}</span>
          <small>{{ song.artist }}</small>
        </p>
        <span class="count">{{ song.count }}<small>次</small></span>
      </li>
    </ol>
  </ReportPage>
</template>

<style scoped>
.site-top {
  background: var(--blue);
}

.stripes {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    -14deg,
    #2560ee 0 34px,
    transparent 34px 68px
  );
}

ol {
  display: grid;
  gap: clamp(8px, 1.5vh, 14px);
  width: min(100%, 820px);
  margin-inline: auto;
}

li {
  --cover-width: clamp(74px, min(22vw, 13vh), 136px);
  position: relative;
  display: grid;
  grid-template-columns: 1.5em var(--cover-width) minmax(0, 1fr) auto;
  align-items: center;
  gap: clamp(8px, 2.4vw, 18px);
  padding: 8px 14px 8px 4px;
  border-radius: 10px;
  background: #fff;
  color: var(--ink);
  overflow: hidden;
}

/* 底色条的长度表示与第一名的比例 */
li::before {
  content: "";
  position: absolute;
  inset: 0;
  width: calc(var(--share) * 100%);
  background: #ffd3e2;
  transform-origin: left;
}

li > * {
  position: relative;
}

li:first-child {
  --cover-width: clamp(104px, min(30vw, 22vh), 250px);
  padding-block: 12px;
}

li:first-child::before {
  background: var(--yellow);
}

.rank {
  margin-inline: auto;
  font-family: var(--num);
  font-weight: 400;
  font-size: clamp(28px, 7.6vw, 44px);
}

.photo {
  border-radius: 5px;
}

p {
  min-width: 0;
  font-size: clamp(16px, 4.3vw, 23px);
  line-height: 1.25;
}

li:first-child p {
  font-size: clamp(19px, 5.3vw, 32px);
}

p span {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  /* 给 g、y 一类的下半部分留位置，不被裁掉 */
  margin-bottom: -0.14em;
  padding-bottom: 0.14em;
  overflow-wrap: anywhere;
}

p small {
  display: block;
  margin-top: 2px;
  color: #6b4a63;
  font-size: 0.72em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.count {
  font-family: var(--num);
  font-weight: 400;
  font-size: clamp(21px, 5.8vw, 32px);
}

.count small {
  margin-left: 0.12em;
  font-family: var(--sans);
  font-weight: 900;
  font-size: 0.52em;
}

@media (min-width: 800px) and (max-height: 960px) {
  ol {
    gap: 7px;
  }

  li {
    --cover-width: 76px;
    padding-block: 5px;
  }

  li:first-child {
    --cover-width: 128px;
    padding-block: 8px;
  }
}

@media (prefers-reduced-motion: no-preference) {
  li {
    --delay: calc((5 - var(--i)) * 150ms);
    animation: year-rise 0.42s var(--delay) both;
  }

  li::before {
    animation: grow 0.7s calc(var(--delay) + 0.2s)
      cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }
}

@keyframes grow {
  from {
    transform: scaleX(0);
  }
}
</style>
