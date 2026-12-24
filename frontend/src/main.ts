import { createApp } from "vue";
import App from "@/AppEntry.vue";
import router from "@/router";
import "@/style.css";
import { syncThemeColor } from "@/theme";
import { applySeasonalTheme } from "@/features/seasonal/seasonalTheme";
import { readStoredSettings } from "@/features/room/useRoomSettings";

void applySeasonalTheme(readStoredSettings().seasonalTheme ?? true);

const app = createApp(App);
app.use(router);
app.mount("#app");
syncThemeColor();
