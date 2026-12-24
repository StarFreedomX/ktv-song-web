import {
  inject,
  onBeforeUnmount,
  onMounted,
  provide,
  type InjectionKey,
  type Ref,
} from "vue";
import { scrollBehavior } from "./motion";

export interface Deck {
  /** 页面文字用到的字体已就绪，可以按实际字宽排版 */
  fontsReady: Readonly<Ref<boolean>>;
  /** 登记一页，轮到它播放时调用 play，每页只播一次 */
  register(page: HTMLElement, play: () => void): void;
}

const deckKey: InjectionKey<Deck> = Symbol("year-report-deck");
const playingKey: InjectionKey<Readonly<Ref<boolean>>> = Symbol(
  "year-report-playing",
);

export const useDeck = () => inject(deckKey)!;

/** 所在页是否已开始播放。 */
export const usePlaying = () => inject(playingKey)!;
export const providePlaying = (playing: Readonly<Ref<boolean>>) =>
  provide(playingKey, playing);

/** 整页翻动的容器：翻到哪页播哪页，键盘翻页也由这里接管。 */
export function provideDeck(
  container: Readonly<Ref<HTMLElement | null>>,
  fontsReady: Readonly<Ref<boolean>>,
) {
  const waiting = new WeakMap<Element, () => void>();
  let touching = false;
  let lastPosition: number | null = null;

  const getPosition = (deck: HTMLElement) => deck.scrollTop / deck.clientHeight;

  function play(page: Element | undefined) {
    if (!page) return;
    waiting.get(page)?.();
    waiting.delete(page);
  }

  // 手指按着时不播；松手后页面往哪页回位，过半就和回位一起开始播。
  function playVisible() {
    const deck = container.value;
    if (touching || !deck) return;
    const position = getPosition(deck);
    const nearest = Math.round(position);
    const moved = lastPosition === null ? 0 : position - lastPosition;
    lastPosition = position;
    if (Math.abs(position - nearest) < 0.01) play(deck.children[nearest]);
    else if (moved) {
      const target = moved > 0 ? Math.ceil(position) : Math.floor(position);
      if (Math.abs(target - position) <= 0.5) play(deck.children[target]);
    }
  }

  function onTouch(event: TouchEvent) {
    touching = event.touches.length > 0;
    if (touching) return;
    lastPosition = null;
    setTimeout(playVisible, 120);
  }

  function onScrollEnd() {
    touching = false;
    playVisible();
  }

  // 翻到一半再按一次方向键，macOS 的 Chrome 会停在两页中间，所以不用浏览器自带的滚动。
  function onKeydown(event: KeyboardEvent) {
    const deck = container.value;
    const target = event.target as HTMLElement;
    const { key, shiftKey } = event;
    const down =
      key === "ArrowDown" || key === "PageDown" || (key === " " && !shiftKey);
    const up =
      key === "ArrowUp" || key === "PageUp" || (key === " " && shiftKey);
    // 等待字体时报告页已挂载，窗口级按键也要遵守容器的禁用状态。
    if (!deck || deck.inert || (!down && !up)) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (target.matches("input")) return;
    if (key === " " && target.matches("button, a")) return;
    event.preventDefault();
    if (event.repeat) return;
    const position = getPosition(deck);
    const index = down
      ? Math.floor(position + 0.1) + 1
      : Math.ceil(position - 0.1) - 1;
    deck.children[index]?.scrollIntoView({ behavior: scrollBehavior() });
  }

  const touchEvents = ["touchstart", "touchend", "touchcancel"] as const;
  onMounted(() => {
    for (const type of touchEvents)
      addEventListener(type, onTouch, { passive: true });
    addEventListener("keydown", onKeydown);
    container.value!.addEventListener("scroll", playVisible, { passive: true });
    container.value!.addEventListener("scrollend", onScrollEnd);
  });
  onBeforeUnmount(() => {
    for (const type of touchEvents) removeEventListener(type, onTouch);
    removeEventListener("keydown", onKeydown);
  });

  provide(deckKey, {
    fontsReady,
    register: (page, onPlay) => waiting.set(page, onPlay),
  });
  return { getPosition, playVisible };
}
