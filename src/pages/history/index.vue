<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import type { MemoFilterMode, MemoItem } from '@/types/memo';
import { useMemoStore } from '@/composables/useMemoStore';
import { memoRepository } from '@/services/memoRepository';
import { getInitialTheme, setNavigationBarTheme, type ThemeMode } from '@/utils/themeUtil';
import { getEmptyNotePenIcon, getEmptyTrashIcon, getHashIcon, getSearchIcon } from '@/utils/iconUtil';
import MemoCard from '@/components/MemoCard.vue';

const isDark = ref<ThemeMode>(getInitialTheme());
const cardStyle = computed(() =>
  isDark.value === 'dark'
    ? 'background-color: var(--hm-bg-elevated); border: 1px solid var(--hm-border-subtle); box-shadow: var(--hm-shadow-float);'
    : 'background-color: var(--hm-bg-elevated); border: 1px solid var(--hm-border-subtle); box-shadow: 0 6px 18px rgba(15, 23, 42, 0.07);'
);
const searchIcon = computed(() => getSearchIcon(isDark.value === 'dark' ? '#A1A1AA' : '#94A3B8'));
const hashIcon = computed(() =>
  getHashIcon(
    showTagPicker.value || selectedTag.value
      ? isDark.value === 'dark'
        ? '#60A5FA'
        : '#2563EB'
      : isDark.value === 'dark'
        ? '#A1A1AA'
        : '#64748B'
  )
);
const emptyIcon = computed(() => {
  const color = isDark.value === 'dark' ? '#71717A' : '#94A3B8';
  return filterMode.value === 'trash' ? getEmptyTrashIcon(color) : getEmptyNotePenIcon(color);
});
const searchQuery = ref('');
const filterMode = ref<MemoFilterMode>('all');
const selectedTag = ref<string | null>(null);
const showTagPicker = ref(false);
const activeMenuMemoId = ref<string | null>(null);

const {
  activeMemos,
  trashMemos,
  totalCount,
  trashCount,
  allTags,
  refreshLists,
  toggleTodoLine,
  togglePin,
  moveToTrash,
  restoreFromTrash,
  deletePermanently,
  clearTrash,
} = useMemoStore();

watch(
  isDark,
  (val) => {
    setNavigationBarTheme(val);
  },
  { immediate: true }
);

onShow(() => {
  isDark.value = getInitialTheme();
  refreshLists();
});

const filteredList = computed(() => {
  const source = filterMode.value === 'trash' ? trashMemos.value : activeMemos.value;
  const keyword = searchQuery.value.trim().toLowerCase();

  return source.filter((item) => {
    if (filterMode.value === 'pinned' && !item.isPinned) {
      return false;
    }
    if (selectedTag.value && !item.tags.includes(selectedTag.value)) {
      return false;
    }
    if (keyword) {
      return item.content.toLowerCase().includes(keyword);
    }
    return true;
  });
});

const selectMode = (mode: MemoFilterMode) => {
  filterMode.value = mode;
  if (mode === 'trash') {
    selectedTag.value = null;
    showTagPicker.value = false;
  }
};

const handleSelectTag = (tag: string) => {
  filterMode.value = 'all';
  selectedTag.value = selectedTag.value === tag ? null : tag;
  showTagPicker.value = false;
};

const handleEdit = (memo: MemoItem) => {
  memoRepository.saveActiveMemoId(memo.id);
  memoRepository.saveDraft(memo.content);
  uni.navigateBack({
    fail: () => {
      uni.reLaunch({ url: '/pages/index/index' });
    },
  });
};

const handleDelete = (id: string) => {
  uni.showModal({
    title: '移入回收站',
    content: '记录将在回收站保留 30 天，可随时恢复，确认删除吗？',
    confirmColor: '#EF4444',
    success: (res) => {
      if (res.confirm) {
        moveToTrash(id);
        uni.showToast({ title: '已移入回收站', icon: 'none', duration: 1200 });
      }
    },
  });
};

const handleRestore = (id: string) => {
  restoreFromTrash(id);
  uni.showToast({ title: '已恢复', icon: 'success', duration: 1000 });
};

const handleHardDelete = (id: string) => {
  uni.showModal({
    title: '彻底删除',
    content: '删除后无法恢复，确认彻底删除这条记录吗？',
    confirmColor: '#EF4444',
    success: (res) => {
      if (res.confirm) {
        deletePermanently(id);
      }
    },
  });
};

const handleClearTrash = () => {
  if (trashCount.value === 0) return;
  uni.showModal({
    title: '清空回收站',
    content: `确认彻底清空 ${trashCount.value} 条回收站记录吗？`,
    confirmColor: '#EF4444',
    success: (res) => {
      if (res.confirm) {
        clearTrash();
        uni.showToast({ title: '已清空', icon: 'none' });
      }
    },
  });
};
</script>

<template>
  <view
    class="page-container min-h-screen flex flex-col px-4 pt-3 pb-10 box-border"
    :class="isDark"
    style="background-color: var(--hm-bg-page); color: var(--hm-text-primary);"
    @tap="activeMenuMemoId = null"
  >
    <!-- 搜索框（参考设置页卡片风格 + 右侧 # 标签筛选按钮） -->
    <view
      class="flex items-center px-3.5 py-2.5 rounded-[12px] mb-2.5"
      :style="cardStyle"
    >
      <image :src="searchIcon" class="w-4 h-4 mr-2.5 shrink-0" mode="aspectFit" />
      <input
        v-model="searchQuery"
        class="flex-1 text-[15px]"
        style="color: var(--hm-text-primary);"
        placeholder="搜索想法或 #标签"
        placeholder-style="color: #94A3B8;"
      />
      <view
        v-if="searchQuery"
        class="h-7 px-2.5 rounded-[8px] flex items-center justify-center shrink-0 mr-1.5"
        style="background-color: var(--hm-color-brand-subtle);"
        @tap.stop="searchQuery = ''"
      >
        <text class="text-[13px] font-medium leading-none" style="color: var(--hm-color-brand);">
          清除
        </text>
      </view>
      <view
        v-if="allTags.length > 0"
        class="w-7 h-7 rounded-[8px] flex items-center justify-center shrink-0 active:opacity-70"
        :style="{
          backgroundColor:
            showTagPicker || selectedTag ? 'var(--hm-color-brand-subtle)' : 'var(--hm-bg-pill)',
        }"
        @tap.stop="showTagPicker = !showTagPicker"
      >
        <image :src="hashIcon" class="w-3.5 h-3.5" mode="aspectFit" />
      </view>
    </view>

    <!-- 标签筛选展开面板（点击搜索框右侧 # 展开） -->
    <view
      v-if="showTagPicker && allTags.length > 0"
      class="px-3.5 py-2.5 rounded-[12px] mb-2.5 flex flex-wrap gap-2"
      :style="cardStyle"
      @tap.stop
    >
      <view
        v-for="tag in allTags"
        :key="tag.name"
        class="h-7 px-2.5 rounded-[8px] flex items-center justify-center active:opacity-70"
        :style="{
          backgroundColor:
            selectedTag === tag.name ? 'var(--hm-color-brand-subtle)' : 'var(--hm-bg-pill)',
        }"
        @tap.stop="handleSelectTag(tag.name)"
      >
        <text
          class="text-[13px] font-medium leading-none"
          :style="{
            color: selectedTag === tag.name ? 'var(--hm-color-brand)' : 'var(--hm-text-secondary)',
          }"
        >
          #{{ tag.name }}
        </text>
      </view>
    </view>

    <!-- 固定 4 等分主 Tab 过滤栏 -->
    <view
      class="w-full mb-3"
      style="border-bottom: 1px solid var(--hm-border);"
    >
      <view class="flex items-center justify-between w-full">
        <view
          class="relative flex-1 py-2.5 text-[15px] text-center transition-all"
          :class="filterMode === 'all' && !selectedTag ? 'font-semibold' : 'font-normal'"
          :style="{ color: filterMode === 'all' && !selectedTag ? 'var(--hm-text-primary)' : 'var(--hm-text-muted)' }"
          @tap="selectMode('all'); selectedTag = null"
        >
          全部 {{ totalCount }}
          <view
            v-if="filterMode === 'all' && !selectedTag"
            class="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full"
            style="background-color: var(--hm-color-brand);"
          />
        </view>

        <view
          class="relative flex-1 py-2.5 text-[15px] text-center transition-all"
          :class="filterMode === 'pinned' ? 'font-semibold' : 'font-normal'"
          :style="{ color: filterMode === 'pinned' ? 'var(--hm-text-primary)' : 'var(--hm-text-muted)' }"
          @tap="selectMode('pinned')"
        >
          置顶
          <view
            v-if="filterMode === 'pinned'"
            class="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full"
            style="background-color: var(--hm-color-brand);"
          />
        </view>

        <view
          class="relative flex-1 py-2.5 text-[15px] text-center transition-all"
          :class="filterMode === 'trash' ? 'font-semibold' : 'font-normal'"
          :style="{ color: filterMode === 'trash' ? 'var(--hm-color-danger)' : 'var(--hm-text-muted)' }"
          @tap="selectMode('trash')"
        >
          回收站{{ trashCount > 0 ? ` ${trashCount}` : '' }}
          <view
            v-if="filterMode === 'trash'"
            class="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full"
            style="background-color: var(--hm-color-danger);"
          />
        </view>
      </view>
    </view>

    <!-- 当前选中的标签筛选提示条 -->
    <view
      v-if="selectedTag"
      class="flex items-center justify-between px-3.5 py-2 mb-3 rounded-[12px]"
      :style="cardStyle"
    >
      <view class="flex items-center gap-2">
        <text class="text-[13px]" style="color: var(--hm-text-muted);">标签筛选</text>
        <view
          class="h-7 px-2.5 rounded-[8px] flex items-center justify-center"
          style="background-color: var(--hm-color-brand-subtle);"
        >
          <text class="text-[13px] font-medium leading-none" style="color: var(--hm-color-brand);">
            #{{ selectedTag }}
          </text>
        </view>
      </view>
      <view
        class="h-7 px-2.5 rounded-[8px] flex items-center justify-center"
        style="background-color: var(--hm-bg-pill);"
        @tap.stop="selectedTag = null"
      >
        <text class="text-[13px] font-medium leading-none" style="color: var(--hm-text-secondary);">
          取消
        </text>
      </view>
    </view>

    <!-- 回收站清空条 -->
    <view
      v-if="filterMode === 'trash' && trashCount > 0"
      class="flex items-center justify-between px-4 py-3 mb-3 rounded-[12px]"
      :style="cardStyle"
    >
      <text class="text-[13px]" style="color: var(--hm-text-muted);">
        共 {{ trashCount }} 条 · 保留 30 天后自动清理
      </text>
      <view
        class="h-8 px-3 rounded-[8px] flex items-center justify-center shrink-0"
        style="background-color: rgba(239, 68, 68, 0.1);"
        @tap="handleClearTrash"
      >
        <text class="text-[13px] font-medium leading-none" style="color: var(--hm-color-danger);">
          清空回收站
        </text>
      </view>
    </view>

    <!-- 卡片列表 -->
    <view v-if="filteredList.length > 0" class="flex-1">
      <MemoCard
        v-for="memo in filteredList"
        :key="memo.id"
        :memo="memo"
        :is-trash="filterMode === 'trash'"
        :menu-open="activeMenuMemoId === memo.id"
        :is-dark="isDark"
        @toggle-todo="toggleTodoLine"
        @toggle-pin="togglePin"
        @edit="handleEdit"
        @delete="handleDelete"
        @restore="handleRestore"
        @hard-delete="handleHardDelete"
        @select-tag="handleSelectTag"
        @menu-toggle="(id) => (activeMenuMemoId = activeMenuMemoId === id ? null : id)"
        @menu-close="activeMenuMemoId = null"
      />
    </view>

    <!-- 空状态（极简纯净展示） -->
    <view v-else class="flex-1 flex flex-col items-center justify-center py-24 text-center">
      <image :src="emptyIcon" class="w-16 h-16 mb-3" mode="aspectFit" />
      <text class="text-[15px] font-medium" style="color: var(--hm-text-sub);">
        {{ filterMode === 'trash' ? '回收站为空' : '暂无记录' }}
      </text>
    </view>
  </view>
</template>
