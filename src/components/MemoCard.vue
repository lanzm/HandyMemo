<script setup lang="ts">
import { ref, computed } from 'vue';
import type { MemoItem } from '@/types/memo';
import type { ThemeMode } from '@/utils/themeUtil';
import { formatRelativeTime, parseMemoLines } from '@/utils/markdownUtil';
import { getTrashRemainingDays } from '@/services/memoRepository';
import {
  getChevronDownIcon,
  getChevronUpIcon,
  getEditIcon,
  getMoreIcon,
  getPinIcon,
  getRestoreIcon,
  getTrashIcon,
} from '@/utils/iconUtil';

interface Props {
  memo: MemoItem;
  isTrash?: boolean;
  menuOpen?: boolean;
  isDark?: ThemeMode;
}

const props = withDefaults(defineProps<Props>(), {
  isTrash: false,
  menuOpen: false,
  isDark: 'light',
});

const cardShellStyle = computed(() => ({
  backgroundColor: 'var(--hm-bg-elevated)',
  border: '1px solid var(--hm-border-subtle)',
  boxShadow:
    props.isDark === 'dark'
      ? 'var(--hm-shadow-float)'
      : '0 6px 18px rgba(15, 23, 42, 0.07)',
  zIndex: props.menuOpen ? 50 : 1,
}));

const menuPanelStyle = computed(() => ({
  backgroundColor: props.isDark === 'dark' ? '#202024' : '#FFFFFF',
  border: '1px solid var(--hm-border-subtle)',
  boxShadow:
    props.isDark === 'dark'
      ? 'inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 12px 30px rgba(0, 0, 0, 0.6)'
      : '0 10px 26px rgba(15, 23, 42, 0.14)',
}));

const emit = defineEmits<{
  (e: 'toggle-todo', memoId: string, lineIndex: number): void;
  (e: 'toggle-pin', memoId: string): void;
  (e: 'edit', memo: MemoItem): void;
  (e: 'delete', memoId: string): void;
  (e: 'restore', memoId: string): void;
  (e: 'hard-delete', memoId: string): void;
  (e: 'select-tag', tag: string): void;
  (e: 'menu-toggle', memoId: string): void;
  (e: 'menu-close'): void;
}>();

const MAX_PREVIEW_LINES = 3;

const chevronIcon = computed(() =>
  isExpanded.value ? getChevronUpIcon('#64748B') : getChevronDownIcon('#64748B')
);
const moreIcon = computed(() =>
  getMoreIcon(props.menuOpen ? '#2563EB' : props.isDark === 'dark' ? '#94A3B8' : '#64748B')
);
const menuIcons = computed(() => {
  const normal = props.isDark === 'dark' ? '#E2E8F0' : '#334155';
  return {
    pin: getPinIcon(props.memo.isPinned ? '#2563EB' : normal),
    edit: getEditIcon(normal),
    delete: getTrashIcon('#EF4444'),
    restore: getRestoreIcon('#2563EB'),
  };
});

const isExpanded = ref(false);

const allLines = computed(() =>
  parseMemoLines(props.memo.content).filter((line) => line.raw.trim().length > 0)
);
const hasMoreLines = computed(() => allLines.value.length > MAX_PREVIEW_LINES);
const visibleLines = computed(() =>
  isExpanded.value || !hasMoreLines.value
    ? allLines.value
    : allLines.value.slice(0, MAX_PREVIEW_LINES)
);
const timeLabel = computed(() => formatRelativeTime(props.memo.createdAt));
const trashRetentionText = computed(() => {
  if (!props.isTrash || !props.memo.deletedAt) return '';
  const days = getTrashRemainingDays(props.memo.deletedAt);
  return days > 0 ? `剩余 ${days} 天` : '即将清理';
});
const imageUrls = computed(() =>
  allLines.value
    .filter((line) => line.kind === 'image' && Boolean(line.imageUrl))
    .map((line) => line.imageUrl as string)
);

const previewImage = (url: string) => {
  if (props.menuOpen) {
    emit('menu-close');
    return;
  }
  uni.previewImage({
    current: url,
    urls: imageUrls.value.length > 0 ? imageUrls.value : [url],
  });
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
        fontSize: '14px',
      }
    : {}),
});

const handleCardTap = () => {
  if (props.menuOpen) {
    emit('menu-close');
    return;
  }
  if (hasMoreLines.value) {
    isExpanded.value = !isExpanded.value;
  }
};

const handleLineTap = (lineIndex: number, isTodo: boolean) => {
  if (props.menuOpen) {
    emit('menu-close');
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
  <view class="relative rounded-[12px] mb-2.5" :style="cardShellStyle">
    <!-- 卡片本体 -->
    <view class="relative rounded-[12px] px-3.5 py-2.5" @tap.stop="handleCardTap">
      <!-- 顶部元信息 + 右上角更多按钮 -->
      <view class="flex items-center justify-between mb-1">
        <view class="flex items-center gap-2">
          <text class="text-[13px] font-normal" style="color: var(--hm-text-muted);">
            {{ timeLabel }}
          </text>
          <view
            v-if="memo.isPinned && !isTrash"
            class="h-5 px-2 rounded-[6px] flex items-center justify-center"
            style="background-color: var(--hm-color-brand-subtle);"
          >
            <text class="text-[12px] font-medium leading-none" style="color: var(--hm-color-brand);">
              置顶
            </text>
          </view>
          <text
            v-if="trashRetentionText"
            class="text-[12px] font-normal"
            style="color: var(--hm-text-sub);"
          >
            · {{ trashRetentionText }}
          </text>
        </view>

        <view
          class="w-7 h-6 rounded-[8px] flex items-center justify-center active:opacity-70"
          :style="{
            backgroundColor: menuOpen ? 'var(--hm-color-brand-subtle)' : 'transparent',
          }"
          @tap.stop="emit('menu-toggle', memo.id)"
        >
          <image :src="moreIcon" class="w-4 h-4" mode="aspectFit" />
        </view>
      </view>

      <!-- 按钮下方展开的小浮层菜单（方案 1：左图标 + 舒适点击热区） -->
      <view
        v-if="menuOpen"
        class="absolute right-3 top-[40px] z-50 min-w-[118px] rounded-[12px] py-1"
        :style="menuPanelStyle"
        @tap.stop
      >
        <template v-if="!isTrash">
          <view
            class="px-4 py-3 flex items-center gap-2.5 whitespace-nowrap active:opacity-60"
            @tap.stop="emit('menu-close'); emit('toggle-pin', memo.id)"
          >
            <image :src="menuIcons.pin" class="w-4 h-4 shrink-0" mode="aspectFit" />
            <text
              class="text-[15px] font-medium leading-none"
              :style="{ color: memo.isPinned ? 'var(--hm-color-brand)' : 'var(--hm-text-primary)' }"
            >
              {{ memo.isPinned ? '取消置顶' : '置顶' }}
            </text>
          </view>
          <view
            class="px-4 py-3 flex items-center gap-2.5 whitespace-nowrap active:opacity-60"
            @tap.stop="emit('menu-close'); emit('edit', memo)"
          >
            <image :src="menuIcons.edit" class="w-4 h-4 shrink-0" mode="aspectFit" />
            <text class="text-[15px] font-medium leading-none" style="color: var(--hm-text-primary);">
              编辑
            </text>
          </view>
          <view class="mx-3 h-[1px]" style="background-color: var(--hm-border-subtle);" />
          <view
            class="px-4 py-3 flex items-center gap-2.5 whitespace-nowrap active:opacity-60"
            @tap.stop="emit('menu-close'); emit('delete', memo.id)"
          >
            <image :src="menuIcons.delete" class="w-4 h-4 shrink-0" mode="aspectFit" />
            <text class="text-[15px] font-medium leading-none" style="color: var(--hm-color-danger);">
              删除
            </text>
          </view>
        </template>
        <template v-else>
          <view
            class="px-4 py-3 flex items-center gap-2.5 whitespace-nowrap active:opacity-60"
            @tap.stop="emit('menu-close'); emit('restore', memo.id)"
          >
            <image :src="menuIcons.restore" class="w-4 h-4 shrink-0" mode="aspectFit" />
            <text class="text-[15px] font-medium leading-none" style="color: var(--hm-color-brand);">
              恢复
            </text>
          </view>
          <view class="mx-3 h-[1px]" style="background-color: var(--hm-border-subtle);" />
          <view
            class="px-4 py-3 flex items-center gap-2.5 whitespace-nowrap active:opacity-60"
            @tap.stop="emit('menu-close'); emit('hard-delete', memo.id)"
          >
            <image :src="menuIcons.delete" class="w-4 h-4 shrink-0" mode="aspectFit" />
            <text class="text-[15px] font-medium leading-none" style="color: var(--hm-color-danger);">
              彻底删除
            </text>
          </view>
        </template>
      </view>

      <!-- 正文行（最多显示 3 行，支持展开全文） -->
      <view class="flex flex-col gap-0.5">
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
              class="text-[16px] leading-[1.55] break-all flex-1"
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
              class="flex-1 pl-2.5 py-0.5 rounded-r-lg border-l-[3px]"
              style="
                border-color: var(--hm-color-brand);
                background-color: var(--hm-bg-sub);
              "
            >
              <text class="text-[16px] leading-[1.55] break-all" style="color: var(--hm-text-secondary);">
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
            <text class="text-[16px] leading-[1.55] font-bold shrink-0" style="color: var(--hm-color-brand);">
              •
            </text>
            <text class="text-[16px] leading-[1.55] break-all flex-1" style="color: var(--hm-text-primary);">
              <text
                v-for="(seg, sIdx) in line.segments"
                :key="sIdx"
                :style="getSegmentStyle(seg)"
              >
                {{ seg.text }}
              </text>
            </text>
          </template>

          <template v-else-if="line.kind === 'image' && line.imageUrl">
            <image
              :src="line.imageUrl"
              class="w-[88px] h-[88px] rounded-[8px] my-0.5"
              style="border: 1px solid var(--hm-border-subtle);"
              mode="aspectFill"
              @tap.stop="previewImage(line.imageUrl)"
            />
          </template>

          <template v-else>
            <text
              class="text-[16px] leading-[1.55] break-all"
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
          </template>
        </view>
      </view>

      <!-- 底栏合并：左侧标签 + 右侧展开/收起 -->
      <view
        v-if="memo.tags.length > 0 || hasMoreLines"
        class="flex items-center justify-between gap-2 mt-1.5"
      >
        <view class="flex flex-wrap gap-2 flex-1">
          <text
            v-for="tag in memo.tags"
            :key="tag"
            class="text-[13px] font-medium leading-none"
            style="color: var(--hm-color-brand);"
            @tap.stop="emit('select-tag', tag)"
          >
            #{{ tag }}
          </text>
        </view>
        <view
          v-if="hasMoreLines"
          class="flex items-center gap-0.5 shrink-0"
          style="opacity: 0.72;"
        >
          <text class="text-[12px] leading-none" style="color: var(--hm-text-muted);">
            {{ isExpanded ? '收起' : '展开' }}
          </text>
          <image :src="chevronIcon" class="w-3.5 h-3.5" mode="aspectFit" />
        </view>
      </view>
    </view>
  </view>
</template>
