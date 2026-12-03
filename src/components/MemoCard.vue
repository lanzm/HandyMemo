<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import type { MemoItem } from '@/types/memo';
import { formatRelativeTime, parseMemoLines } from '@/utils/markdownUtil';
import { getChevronDownIcon, getChevronUpIcon } from '@/utils/iconUtil';

interface Props {
  memo: MemoItem;
  isTrash?: boolean;
  isSwiped?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  isTrash: false,
  isSwiped: false,
});

const emit = defineEmits<{
  (e: 'toggle-todo', memoId: string, lineIndex: number): void;
  (e: 'toggle-pin', memoId: string): void;
  (e: 'edit', memo: MemoItem): void;
  (e: 'delete', memoId: string): void;
  (e: 'restore', memoId: string): void;
  (e: 'hard-delete', memoId: string): void;
  (e: 'select-tag', tag: string): void;
  (e: 'swipe-open', memoId: string): void;
  (e: 'swipe-close'): void;
}>();

const MAX_PREVIEW_LINES = 3;
const ACTION_WIDTH = props.isTrash ? 140 : 174;

const chevronIcon = computed(() =>
  isExpanded.value ? getChevronUpIcon('#64748B') : getChevronDownIcon('#64748B')
);

const isExpanded = ref(false);
const offsetX = ref(0);
const isDragging = ref(false);

let startX = 0;
let startY = 0;
let startOffset = 0;
let isHorizontalSwipe: boolean | null = null;
let didSwipeMove = false;

watch(
  () => props.isSwiped,
  (val) => {
    if (!val && !isDragging.value) {
      offsetX.value = 0;
    } else if (val && !isDragging.value) {
      offsetX.value = -ACTION_WIDTH;
    }
  }
);

const allLines = computed(() => parseMemoLines(props.memo.content));
const hasMoreLines = computed(() => allLines.value.length > MAX_PREVIEW_LINES);
const visibleLines = computed(() =>
  isExpanded.value || !hasMoreLines.value
    ? allLines.value
    : allLines.value.slice(0, MAX_PREVIEW_LINES)
);
const timeLabel = computed(() => formatRelativeTime(props.memo.createdAt));

const onTouchStart = (e: unknown) => {
  const touch = (e as { touches?: Array<{ clientX: number; clientY: number }> })?.touches?.[0];
  if (!touch) return;
  startX = touch.clientX;
  startY = touch.clientY;
  startOffset = offsetX.value;
  isHorizontalSwipe = null;
  didSwipeMove = false;
  isDragging.value = true;
};

const onTouchMove = (e: unknown) => {
  const touch = (e as { touches?: Array<{ clientX: number; clientY: number }> })?.touches?.[0];
  if (!touch) return;
  const dx = touch.clientX - startX;
  const dy = touch.clientY - startY;

  if (isHorizontalSwipe === null) {
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
    isHorizontalSwipe = Math.abs(dx) > Math.abs(dy);
  }
  if (!isHorizontalSwipe) return;

  didSwipeMove = true;
  const next = Math.min(0, Math.max(-ACTION_WIDTH, startOffset + dx));
  offsetX.value = next;
};

const onTouchEnd = () => {
  isDragging.value = false;
  if (!isHorizontalSwipe) {
    return;
  }
  if (offsetX.value < -ACTION_WIDTH * 0.4) {
    offsetX.value = -ACTION_WIDTH;
    emit('swipe-open', props.memo.id);
  } else {
    offsetX.value = 0;
    emit('swipe-close');
  }
};

const getSegmentStyle = (seg: { bold: boolean; italic?: boolean; code?: boolean }) => ({
  fontWeight: seg.bold ? '700' : '400',
  fontStyle: seg.italic ? 'italic' : 'normal',
  ...(seg.code
    ? {
        fontFamily: 'monospace',
        backgroundColor: 'var(--hm-bg-pill)',
        padding: '1px 4px',
        borderRadius: '4px',
        fontSize: '12px',
      }
    : {}),
});

const handleCardTap = () => {
  if (didSwipeMove) {
    didSwipeMove = false;
    return;
  }
  if (offsetX.value < -10 || props.isSwiped) {
    offsetX.value = 0;
    emit('swipe-close');
    return;
  }
  if (hasMoreLines.value) {
    isExpanded.value = !isExpanded.value;
  }
};

const handleLineTap = (lineIndex: number, isTodo: boolean) => {
  if (offsetX.value < -10 || props.isSwiped) {
    offsetX.value = 0;
    emit('swipe-close');
    return;
  }
  if (!isTodo || props.isTrash) {
    handleCardTap();
    return;
  }
  emit('toggle-todo', props.memo.id, lineIndex);
};
</script>

<template>
  <view class="relative overflow-hidden rounded-[10px] mb-2">
    <!-- 底层右侧左滑操作区（静止时不显示，彻底避免边缘漏色） -->
    <view
      v-if="offsetX < -2 || isSwiped"
      class="absolute flex items-stretch overflow-hidden rounded-r-[10px]"
      :style="{
        top: '1px',
        bottom: '1px',
        right: '1px',
        width: `${ACTION_WIDTH}px`,
      }"
    >
      <template v-if="!isTrash">
        <view
          class="flex-1 flex-center text-xs font-semibold text-white active:opacity-80"
          style="background-color: var(--hm-color-brand);"
          @tap.stop="offsetX = 0; emit('swipe-close'); emit('toggle-pin', memo.id)"
        >
          {{ memo.isPinned ? '取消置顶' : '置顶' }}
        </view>
        <view
          class="flex-1 flex-center text-xs font-semibold text-white active:opacity-80"
          style="background-color: #64748B;"
          @tap.stop="offsetX = 0; emit('swipe-close'); emit('edit', memo)"
        >
          编辑
        </view>
        <view
          class="flex-1 flex-center text-xs font-semibold text-white active:opacity-80"
          style="background-color: var(--hm-color-danger);"
          @tap.stop="offsetX = 0; emit('swipe-close'); emit('delete', memo.id)"
        >
          删除
        </view>
      </template>
      <template v-else>
        <view
          class="flex-1 flex-center text-xs font-semibold text-white active:opacity-80"
          style="background-color: var(--hm-color-brand);"
          @tap.stop="offsetX = 0; emit('swipe-close'); emit('restore', memo.id)"
        >
          恢复
        </view>
        <view
          class="flex-1 flex-center text-xs font-semibold text-white active:opacity-80"
          style="background-color: var(--hm-color-danger);"
          @tap.stop="offsetX = 0; emit('swipe-close'); emit('hard-delete', memo.id)"
        >
          彻底删除
        </view>
      </template>
    </view>

    <!-- 上层卡片本体 -->
    <view
      class="relative z-10 rounded-[10px] px-3.5 py-2.5"
      :style="{
        backgroundColor: 'var(--hm-bg-list-card)',
        transform: `translateX(${offsetX}px)`,
        transition: isDragging ? 'none' : 'transform 0.2s ease-out',
      }"
      @touchstart="onTouchStart"
      @touchmove="onTouchMove"
      @touchend="onTouchEnd"
      @tap="handleCardTap"
    >
      <!-- 顶部元信息 -->
      <view class="flex items-center justify-between mb-2">
        <view class="flex items-center gap-2">
          <text class="text-xs font-normal" style="color: var(--hm-text-muted);">
            {{ timeLabel }}
          </text>
          <view
            v-if="memo.isPinned && !isTrash"
            class="px-1.5 py-0.5 rounded text-[10px] font-medium"
            style="background-color: var(--hm-color-brand-subtle); color: var(--hm-color-brand);"
          >
            置顶
          </view>
        </view>
      </view>

      <!-- 正文行（最多显示 3 行，支持展开全文） -->
      <view class="flex flex-col gap-1">
        <view
          v-for="line in visibleLines"
          :key="line.index"
          class="flex items-start gap-2"
          @tap.stop="handleLineTap(line.index, line.kind === 'todo')"
        >
          <template v-if="line.kind === 'todo'">
            <view
              class="w-4 h-4 mt-0.5 rounded flex-center shrink-0 border transition-all"
              :style="
                line.checked
                  ? 'background-color: var(--hm-color-success); border-color: var(--hm-color-success);'
                  : 'border-color: var(--hm-text-muted); background-color: transparent;'
              "
            >
              <text v-if="line.checked" class="text-[10px] text-white font-bold">✓</text>
            </view>
            <text
              class="text-sm leading-relaxed break-all flex-1"
              :style="{
                color: line.checked ? 'var(--hm-text-sub)' : 'var(--hm-text-primary)',
                textDecoration: line.checked ? 'line-through' : 'none',
              }"
            >
              <text
                v-for="(seg, sIdx) in line.segments"
                :key="sIdx"
                :style="getSegmentStyle(seg)"
              >
                {{ seg.text }}
              </text>
            </text>
          </template>

          <template v-else-if="line.kind === 'quote'">
            <view
              class="flex-1 pl-3 py-1 rounded-r-lg border-l-[3px]"
              style="
                border-color: var(--hm-color-brand);
                background-color: var(--hm-bg-sub);
              "
            >
              <text class="text-sm leading-relaxed break-all" style="color: var(--hm-text-secondary);">
                <text
                  v-for="(seg, sIdx) in line.segments"
                  :key="sIdx"
                  :style="getSegmentStyle(seg)"
                >
                  {{ seg.text }}
                </text>
              </text>
            </view>
          </template>

          <template v-else-if="line.kind === 'list'">
            <text class="text-sm leading-relaxed font-bold shrink-0" style="color: var(--hm-color-brand);">
              •
            </text>
            <text class="text-sm leading-relaxed break-all flex-1" style="color: var(--hm-text-primary);">
              <text
                v-for="(seg, sIdx) in line.segments"
                :key="sIdx"
                :style="getSegmentStyle(seg)"
              >
                {{ seg.text }}
              </text>
            </text>
          </template>

          <template v-else>
            <text
              v-if="line.raw.trim().length > 0"
              class="text-sm leading-relaxed break-all"
              style="color: var(--hm-text-primary);"
            >
              <text
                v-for="(seg, sIdx) in line.segments"
                :key="sIdx"
                :style="getSegmentStyle(seg)"
              >
                {{ seg.text }}
              </text>
            </text>
            <view v-else class="h-1" />
          </template>
        </view>
      </view>

      <!-- 超过 3 行的展开/收起指示（整张卡片可点展开/收起） -->
      <view
        v-if="hasMoreLines"
        class="w-full pt-2 pb-0.5 flex-center gap-1"
        style="opacity: 0.72;"
      >
        <text class="text-xs" style="color: var(--hm-text-muted);">
          {{ isExpanded ? '收起全文' : '展开全文' }}
        </text>
        <image :src="chevronIcon" class="w-3.5 h-3.5" mode="aspectFit" />
      </view>

      <!-- 标签（极简纯文字样式） -->
      <view v-if="memo.tags.length > 0" class="flex flex-wrap gap-2 mt-1.5">
        <text
          v-for="tag in memo.tags"
          :key="tag"
          class="text-xs font-medium"
          style="color: var(--hm-color-brand);"
          @tap.stop="emit('select-tag', tag)"
        >
          #{{ tag }}
        </text>
      </view>
    </view>
  </view>
</template>
