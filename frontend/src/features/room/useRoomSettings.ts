import { ref, watch, type InjectionKey, type Ref } from "vue";
import type { RoomSettings } from "@/types";
import { applyTheme } from "@/theme";
import { applySeasonalTheme } from "@/features/seasonal/seasonalTheme";

const SETTINGS_KEY = "ktv_config";

/** 当前用户的昵称，用来认出自己点的歌。 */
export const nicknameKey: InjectionKey<Ref<string>> = Symbol("nickname");

export function readStoredSettings(): Partial<RoomSettings> {
  try {
    const settings: Partial<RoomSettings> = JSON.parse(
      localStorage.getItem(SETTINGS_KEY) || "{}",
    );
    settings.nickname ??= localStorage.getItem("ktv_nickname") ?? "";
    return settings;
  } catch {
    return {};
  }
}

export function useRoomSettings() {
  const localData = readStoredSettings();

  // 统一配置中缺失的字段仍读取旧存储键。
  const settings = ref<RoomSettings>({
    nickname: localData.nickname ?? "",
    insertMode: localData.insertMode === "tail" ? "tail" : "rotation",
    jumpMode:
      localData.jumpMode ??
      ((localStorage.getItem("ktv_jump_mode") as
        RoomSettings["jumpMode"] | null) ||
        "web"),
    skipJumpConfirmation: localData.skipJumpConfirmation ?? false,
    hostMode:
      localData.hostMode ?? localStorage.getItem("ktv_host_mode") === "true",
    wsMode: localData.wsMode ?? localStorage.getItem("ktv_ws_mode") !== "false",
    bilibiliInstrumentalWarning: localData.bilibiliInstrumentalWarning ?? true,
    theme: localData.theme ?? "system",
    seasonalTheme: localData.seasonalTheme ?? true,
  });

  watch(
    settings,
    (value) => {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(value));
    },
    { deep: true },
  );

  watch(() => settings.value.theme, applyTheme);
  watch(() => settings.value.seasonalTheme, applySeasonalTheme);

  return settings;
}
