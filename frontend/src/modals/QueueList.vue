<template>
  <div v-show="active" class="queue-list-container" :class="{ dragging }">
    <draggable
      :model-value="queueList"
      @update:model-value="$emit('update:queueList', $event as QueueItem[])"
      item-key="id"
      handle=".drag-handle"
      ghost-class="ghost-card"
      :animation="300"
      @start="$emit('drag-start')"
      @end="$emit('drag-end')"
      @change="$emit('drag-change', $event as QueueDragChange)"
    >
      <template #item="{ element }: { element: QueueItem }">
        <div
          :key="element.id"
          :data-song-id="element.id"
          @click="$emit('go-to', element)"
          :is-deleting="element.isDeleting ? 'true' : 'false'"
          :class="[
            'song-card group',
            element.isNew ? 'slide-in-item' : '',
            element.isNewActive ? 'slide-in-active' : '',
            element.isDeleting ? 'slide-out-item' : '',
            element.isMoved ? 'highlight-change' : '',
            element.isTop ? 'highlight-top' : '',
            element.isAffected ? 'highlight-affected' : '',
          ]"
        >
          <div class="drag-handle" @click.stop>
            <GripVertical :size="15" :stroke-width="2.5" aria-hidden="true" />
          </div>

          <div class="song-content">
            <div class="song-title">
              {{ element.title }}
            </div>
            <div class="song-meta">
              <SongOwner
                v-if="element.addedBy"
                class="user-tag"
                :name="element.addedBy"
              />
              <div class="song-url">{{ element.url }}</div>
            </div>
          </div>

          <div class="song-actions">
            <SongCardAction
              :icon="isFavorited(element) ? BookmarkCheck : BookmarkPlus"
              :pressed="isFavorited(element)"
              label="收藏"
              @click.stop="$emit('toggle-favorite', element)"
            />
            <SongCardAction
              :icon="ArrowUpToLine"
              label="置顶"
              tone="warning"
              @click.stop="$emit('move-top', element)"
            />
            <SongCardAction
              :icon="SquarePen"
              label="编辑"
              @click.stop="$emit('edit', element)"
            />
            <SongCardAction
              :icon="Trash"
              label="删除"
              tone="danger"
              @click.stop="$emit('remove', element)"
            />
          </div>
        </div>
      </template>
    </draggable>

    <div v-if="queueList.length === 0" class="empty-state">待唱列表是空的</div>
  </div>
</template>

<script setup lang="ts">
import {
  ArrowUpToLine,
  BookmarkCheck,
  BookmarkPlus,
  GripVertical,
  SquarePen,
  Trash,
} from "@lucide/vue";
import type { PropType } from "vue";
import draggable from "vuedraggable";
import SongOwner from "@/features/room/SongOwner.vue";
import SongCardAction from "@/features/room/SongCardAction.vue";
import type { QueueDragChange, QueueItem, Song } from "@/types/song";

defineProps({
  active: Boolean,
  queueList: { type: Array as PropType<QueueItem[]>, required: true },
  isFavorited: {
    type: Function as PropType<(song: Song) => boolean>,
    required: true,
  },
  dragging: Boolean,
});

defineEmits<{
  "update:queueList": [queue: QueueItem[]];
  "drag-start": [];
  "drag-end": [];
  "drag-change": [change: QueueDragChange];
  "go-to": [song: QueueItem];
  "toggle-favorite": [song: QueueItem];
  "move-top": [song: QueueItem];
  edit: [song: QueueItem];
  remove: [song: QueueItem];
}>();
</script>

<style scoped>
@reference "../style.css";

.queue-list-container {
  /* === 变量映射 === */
  --card-bg: var(--surface-card);
  --card-border: var(--border-base);
  --card-pulse-bg: var(--brand-surface);
  --card-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);

  --text-title: var(--text-main);
  --text-active: var(--brand-text);

  --tag-bg: var(--surface-chip);
  --tag-text: var(--text-sub);

  --drag-handle-color: var(--text-muted);

  @variant dark {
    --card-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
  }
}

.song-card {
  @apply mb-3 p-4 rounded-xl border flex items-center;
  background-color: var(--card-bg);
  border-color: var(--card-border);
  box-shadow: var(--card-shadow);
}

/* 自己点的歌 */
.song-card:has(.song-owner-own) {
  --card-bg: var(--brand-surface);
  --card-border: var(--brand-border);
  --card-pulse-bg: var(--brand-tint);
}

.song-card:hover {
  border-color: var(--brand-border);
}

/* 拖拽中的样式 */
.ghost-card {
  @apply opacity-30 border-dashed border-2;
  border-color: var(--brand-color);
}

.drag-handle {
  @apply p-2 mr-2 cursor-grab active:cursor-grabbing transition-colors;
  color: var(--drag-handle-color);
}

.drag-handle:hover {
  color: var(--brand-text);
}

.song-content {
  @apply flex-1 min-w-0 pr-2 cursor-pointer;
}

.song-title {
  @apply text-sm font-bold truncate transition-colors leading-tight;
  color: var(--text-title);
}

.song-card:hover .song-title {
  color: var(--text-active);
}

/* 拖拽期间抑制 hover 变色：sortable 重排后浏览器可能把 :hover 卡在错误卡片上，
   导致"位置3的卡标题变红"这类假悬停，拖拽中统一保持标题原色 */
.queue-list-container.dragging .song-card:hover .song-title {
  color: var(--text-title);
}

.song-meta {
  @apply flex items-center gap-1.5 mt-0.5;
}

.user-tag {
  @apply shrink-0 text-[9px] px-1 rounded-sm font-medium;
  background-color: var(--tag-bg);
  color: var(--tag-text);
}

.song-url {
  @apply text-[11px] truncate opacity-70;
  color: var(--text-sub);
}

.song-actions {
  @apply flex items-center;
}

.empty-state {
  @apply text-center py-20;
  color: var(--text-sub);
}

/* === 原有动画逻辑保留 === */
.highlight-change {
  animation: pulse-brand 2s infinite;
}

@keyframes pulse-brand {
  0% {
    border-color: var(--card-border);
  }
  50% {
    border-color: var(--brand-color);
    box-shadow: 0 0 10px rgba(var(--brand-color-rgb), 0.2);
  }
  100% {
    border-color: var(--card-border);
  }
}

/* 置顶：先闪一下再停在橙色强调 */
.highlight-top {
  animation: pulseTop 2s ease;
  border-color: var(--warning-text);
  background-color: var(--warning-bg);
}

@keyframes pulseTop {
  0% {
    border-color: var(--warning-text);
    background-color: var(--warning-bg);
  }
  100% {
    border-color: var(--card-border);
    background-color: var(--card-bg);
  }
}

/* 被动：因其他歌移动而换位 */
.highlight-affected {
  animation: pulseAffected 0.8s ease;
}

@keyframes pulseAffected {
  0% {
    background-color: var(--card-bg);
  }
  50% {
    background-color: var(--card-pulse-bg);
    border-color: var(--brand-border);
  }
  100% {
    background-color: var(--card-bg);
    border-color: var(--card-border);
  }
}
</style>
