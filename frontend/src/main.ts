import { createApp } from "vue";
import App from "@/AppEntry.vue";
import router from "@/router";
import "@/style.css";
import { syncThemeColor } from "@/theme";

const app = createApp(App);
app.use(router);
app.mount("#app");
syncThemeColor();
