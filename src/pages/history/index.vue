<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import type { MemoFilterMode, MemoItem } from '@/types/memo';
import { useMemoStore } from '@/composables/useMemoStore';
import { memoRepository } from '@/services/memoRepository';
import { hasPendingTodos } from '@/utils/markdownUtil';
import { getInitialTheme, setNavigationBarTheme, type ThemeMode } from '@/utils/themeUtil';
import { getEmptyNotePenIcon, getEmptyTrashIcon, getSearchIcon } from '@/utils/iconUtil';
import MemoCard from '@/components/MemoCard.vue';

const isDark = ref<ThemeMode>(getInitialTheme());
const searchIcon = computed(() => getSearchIcon(isDark.value === 'dark' ? '#A1A1AA' : '#94A3B8'));
const emptyIcon = computed(() => {
  const color = isDark.value === 'dark' ? '#71717A' : '#94A3B8';
  return filterMode.value === 'trash' ? getEmptyTrashIcon(color) : getEmptyNotePenIcon(color);
});
const searchQuery = ref('');
const filterMode = ref<MemoFilterMode>('all');
const selectedTag = ref<string | null>(null);
const swipedMemoId = ref<string | null>(null);

const {
  activeMemos,
  trashMemos,
  totalCount,
  trashCount,
  pendingTodoCount,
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
    if (filterMode.value === 'todo' && !hasPendingTodos(item.content)) {
      return false;
    }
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
  }
};

const handleSelectTag = (tag: string) => {
  filterMode.value = 'all';
  selectedTag.value = selectedTag.value === tag ? null : tag;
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
  moveToTrash(id);
  uni.showToast({ title: '已移入回收站', icon: 'none', duration: 1200 });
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
  >
    <!-- 搜索框（8px 小圆角浅灰底） -->
    <view
      class="flex items-center px-3 py-2 rounded-lg mb-2"
      style="background-color: var(--hm-bg-pill);"
    >
      <image :src="searchIcon" class="w-4 h-4 mr-2 shrink-0" mode="aspectFit" />
      <input
        v-model="searchQuery"
        class="flex-1 text-sm"
        style="color: var(--hm-text-primary);"
        placeholder="搜索想法或 #标签"
        placeholder-style="color: #94A3B8;"
      />
      <text
        v-if="searchQuery"
        class="text-xs px-1.5 py-0.5"
        style="color: var(--hm-text-sub);"
        @tap="searchQuery = ''"
      >
        清除
      </text>
    </view>

    <!-- 方案 2：极简下划线 Tab 过滤栏（主 Tab 等分铺满 + 通栏细底线） -->
    <view
      class="w-full mb-2.5"
      style="border-bottom: 1px solid var(--hm-border);"
    >
      <scroll-view scroll-x class="whitespace-nowrap w-full">
        <view
          class="flex items-center w-full"
          :class="allTags.length > 0 ? 'gap-6 px-1' : 'justify-between'"
        >
          <view
            class="relative py-2.5 text-sm text-center transition-all"
            :class="[
              allTags.length === 0 ? 'flex-1' : 'shrink-0',
              filterMode === 'all' && !selectedTag ? 'font-semibold' : 'font-normal',
            ]"
            :style="{ color: filterMode === 'all' && !selectedTag ? 'var(--hm-text-primary)' : 'var(--hm-text-muted)' }"
            @tap="selectMode('all'); selectedTag = null"
          >
            全部 {{ totalCount }}
            <view
              v-if="filterMode === 'all' && !selectedTag"
              class="absolute bottom-0 left-2 right-2 h-[2.5px] rounded-full"
              style="background-color: var(--hm-color-brand);"
            />
          </view>

          <view
            class="relative py-2.5 text-sm text-center transition-all"
            :class="[
              allTags.length === 0 ? 'flex-1' : 'shrink-0',
              filterMode === 'todo' ? 'font-semibold' : 'font-normal',
            ]"
            :style="{ color: filterMode === 'todo' ? 'var(--hm-text-primary)' : 'var(--hm-text-muted)' }"
            @tap="selectMode('todo')"
          >
            待办 {{ pendingTodoCount }}
            <view
              v-if="filterMode === 'todo'"
              class="absolute bottom-0 left-2 right-2 h-[2.5px] rounded-full"
              style="background-color: var(--hm-color-brand);"
            />
          </view>

          <view
            class="relative py-2.5 text-sm text-center transition-all"
            :class="[
              allTags.length === 0 ? 'flex-1' : 'shrink-0',
              filterMode === 'pinned' ? 'font-semibold' : 'font-normal',
            ]"
            :style="{ color: filterMode === 'pinned' ? 'var(--hm-text-primary)' : 'var(--hm-text-muted)' }"
            @tap="selectMode('pinned')"
          >
            置顶
            <view
              v-if="filterMode === 'pinned'"
              class="absolute bottom-0 left-2 right-2 h-[2.5px] rounded-full"
              style="background-color: var(--hm-color-brand);"
            />
          </view>

          <view
            v-for="tag in allTags"
            :key="tag.name"
            class="relative py-2.5 text-sm shrink-0 transition-all"
            :class="selectedTag === tag.name ? 'font-semibold' : 'font-normal'"
            :style="{ color: selectedTag === tag.name ? 'var(--hm-color-brand)' : 'var(--hm-text-muted)' }"
            @tap="handleSelectTag(tag.name)"
          >
            #{{ tag.name }} {{ tag.count }}
            <view
              v-if="selectedTag === tag.name"
              class="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full"
              style="background-color: var(--hm-color-brand);"
            />
          </view>

          <view
            class="relative py-2.5 text-sm text-center transition-all"
            :class="[
              allTags.length === 0 ? 'flex-1' : 'shrink-0',
              filterMode === 'trash' ? 'font-semibold' : 'font-normal',
            ]"
            :style="{ color: filterMode === 'trash' ? 'var(--hm-color-danger)' : 'var(--hm-text-muted)' }"
            @tap="selectMode('trash')"
          >
            回收站{{ trashCount > 0 ? ` ${trashCount}` : '' }}
            <view
              v-if="filterMode === 'trash'"
              class="absolute bottom-0 left-2 right-2 h-[2.5px] rounded-full"
              style="background-color: var(--hm-color-danger);"
            />
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 回收站清空条 -->
    <view
      v-if="filterMode === 'trash' && trashCount > 0"
      class="flex items-center justify-between px-3 py-2 mb-3 rounded-xl border"
      style="background-color: var(--hm-bg-section); border-color: var(--hm-border-section);"
    >
      <text class="text-xs" style="color: var(--hm-text-muted);">
        回收站共 {{ trashCount }} 条记录
      </text>
      <text class="text-xs font-semibold" style="color: var(--hm-color-danger);" @tap="handleClearTrash">
        清空回收站
      </text>
    </view>

    <!-- 卡片列表 -->
    <view v-if="filteredList.length > 0" class="flex-1">
      <MemoCard
        v-for="memo in filteredList"
        :key="memo.id"
        :memo="memo"
        :is-trash="filterMode === 'trash'"
        :is-swiped="swipedMemoId === memo.id"
        @toggle-todo="toggleTodoLine"
        @toggle-pin="togglePin"
        @edit="handleEdit"
        @delete="handleDelete"
        @restore="handleRestore"
        @hard-delete="handleHardDelete"
        @select-tag="handleSelectTag"
        @swipe-open="(id) => (swipedMemoId = id)"
        @swipe-close="swipedMemoId = null"
      />
    </view>

    <!-- 空状态（极简纯净展示） -->
    <view v-else class="flex-1 flex flex-col items-center justify-center py-24 text-center">
      <image :src="emptyIcon" class="w-16 h-16 mb-3" mode="aspectFit" />
      <text class="text-sm font-medium" style="color: var(--hm-text-sub);">
        {{ filterMode === 'trash' ? '回收站为空' : '暂无记录' }}
      </text>
    </view>
  </view>
</template>
