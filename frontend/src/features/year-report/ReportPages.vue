<script setup lang="ts">
import BiggestSessionPage from "./pages/BiggestSessionPage.vue";
import FirstVisitPage from "./pages/FirstVisitPage.vue";
import OnlyMinePage from "./pages/OnlyMinePage.vue";
import PartnerPage from "./pages/PartnerPage.vue";
import SharePage from "./pages/SharePage.vue";
import SiteTopPage from "./pages/SiteTopPage.vue";
import SiteTotalPage from "./pages/SiteTotalPage.vue";
import TeaserPage from "./pages/TeaserPage.vue";
import TotalPage from "./pages/TotalPage.vue";
import YearSongPage from "./pages/YearSongPage.vue";
import type { PersonReport, SiteReport } from "./types";

defineProps<{ person: PersonReport; site: SiteReport }>();
defineEmits<{ restart: [] }>();
</script>

<template>
  <FirstVisitPage :person />
  <TotalPage :person />
  <!-- 今年只来过一场又没别人点歌，和上一页说的是同一件事 -->
  <BiggestSessionPage
    v-if="
      person.biggest &&
      (person.sessions.length > 1 || person.biggest.companions.length)
    "
    :person
    :session="person.biggest"
  />
  <PartnerPage v-if="person.partner" :person :partner="person.partner" />
  <OnlyMinePage v-if="person.onlyMine.songs.length" :person />
  <SiteTopPage v-if="site.top.length" :site />
  <SiteTotalPage :person :site />
  <template v-if="person.yearSong">
    <TeaserPage :person />
    <YearSongPage :person :year-song="person.yearSong" />
  </template>
  <SharePage :person @restart="$emit('restart')" />
</template>
