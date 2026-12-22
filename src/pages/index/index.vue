<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue';
import { onShow, onHide } from '@dcloudio/uni-app';
import { useMemoStore } from '@/composables/useMemoStore';
import { memoRepository } from '@/services/memoRepository';
import { fetchSimpleWeather, type SimpleWeatherInfo } from '@/services/weatherService';
import { uploadImageWithConfiguredHost } from '@/services/imageHostService';
import { markdownToEditorHtml, editorHtmlToMarkdown } from '@/utils/markdownUtil';
import {
  getInitialTheme,
  setNavigationBarTheme,
  type ThemeMode,
} from '@/utils/themeUtil';
import MemoEditor from '@/components/memo-editor/MemoEditor.vue';
import MemoToolbar from '@/components/memo-editor/MemoToolbar.vue';
import HeroDateHeader from '@/components/HeroDateHeader.vue';
import editorStore from '@/components/memo-editor/editorStore.js';
import {
  addImage,
  addLink,
  addTopic,
} from '@/components/memo-editor/editorUtils.js';

interface SvEditorContext {
  setContents: (options: { html: string; success?: () => void }) => void;
  insertText: (options: { text: string }) => void;
  focus?: () => void;
  clear: () => void;
  blur: () => void;
}

interface SvInputEvent {
  html?: string;
  text?: string;
}

interface SvMoreItemEvent {
  name: string;
  value?: string;
  link?: string;
  text?: string;
  file?: Array<{ path: string }>;
}

const isDark = ref<ThemeMode>(getInitialTheme());
const draftText = ref(memoRepository.getDraft());
const currentMemoId = ref<string | null>(memoRepository.getActiveMemoId());
const saveState = ref<'idle' | 'saving' | 'saved'>('idle');
// 单向空态开关：仅首次打开小程序且无草稿时展示开屏变形动画，进入后不再退回空态
const isIdleEmpty = ref(!draftText.value.trim());
const weatherInfo = ref<SimpleWeatherInfo | null>(null);
const isSketchOpen = ref(false);
const useKeyboardLift = ref(false);
let hasOpenedKeyboardOnce = false;
const toolbarRef = ref<{ closeMorePop?: () => void; closePanel?: () => void } | null>(null);

let editorCtx: SvEditorContext | null = null;
let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
let savedFadeTimer: ReturnType<typeof setTimeout> | null = null;
let focusTimer: ReturnType<typeof setTimeout> | null = null;
let lastToolbarTouchAt = 0;
let shouldAutoFocusOnReady = false;

const {
  activeMemos,
  allTags,
  totalCount,
  refreshLists,
  addMemo,
  updateMemo,
} = useMemoStore();

watch(
  isDark,
  (val) => {
    setNavigationBarTheme(val);
  },
  { immediate: true }
);

const clearAutoSaveTimer = () => {
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = null;
  }
};

const clearSavedFadeTimer = () => {
  if (savedFadeTimer) {
    clearTimeout(savedFadeTimer);
    savedFadeTimer = null;
  }
};

const flushAutoSave = () => {
  clearAutoSaveTimer();
  clearSavedFadeTimer();
  const trimmed = draftText.value.trim();
  if (!trimmed) {
    saveState.value = 'idle';
    return;
  }

  if (currentMemoId.value) {
    const updated = updateMemo(currentMemoId.value, draftText.value);
    if (!updated) {
      const created = addMemo(draftText.value);
      currentMemoId.value = created?.id ?? null;
    }
  } else {
    const created = addMemo(draftText.value);
    currentMemoId.value = created?.id ?? null;
  }
  memoRepository.saveActiveMemoId(currentMemoId.value);
  saveState.value = 'saved';

  savedFadeTimer = setTimeout(() => {
    saveState.value = 'idle';
  }, 1500);
};

const scheduleAutoSave = () => {
  clearAutoSaveTimer();
  clearSavedFadeTimer();
  if (!draftText.value.trim()) {
    saveState.value = 'idle';
    return;
  }
  saveState.value = 'saving';
  autoSaveTimer = setTimeout(() => {
    flushAutoSave();
  }, 500);
};

watch(draftText, (val) => {
  memoRepository.saveDraft(val);
  scheduleAutoSave();
});

const syncEditorContent = (md: string) => {
  if (!editorCtx) return;
  if (!md) {
    editorCtx.clear();
  } else {
    editorCtx.setContents({
      html: markdownToEditorHtml(md),
    });
  }
};

onShow(() => {
  isDark.value = getInitialTheme();
  refreshLists();
  fetchSimpleWeather().then((info) => {
    if (info) weatherInfo.value = info;
  });
  const storedId = memoRepository.getActiveMemoId();
  currentMemoId.value = storedId;

  if (storedId && !activeMemos.value.some((m) => m.id === storedId)) {
    clearAutoSaveTimer();
    currentMemoId.value = null;
    memoRepository.saveActiveMemoId(null);
    draftText.value = '';
    memoRepository.saveDraft('');
    saveState.value = 'idle';
    syncEditorContent('');
  } else if (storedId) {
    const latest = activeMemos.value.find((m) => m.id === storedId);
    if (latest) {
      clearAutoSaveTimer();
      clearSavedFadeTimer();
      draftText.value = latest.content;
      memoRepository.saveDraft(latest.content);
      saveState.value = 'idle';
      syncEditorContent(latest.content);
      isIdleEmpty.value = false;
    }
  }
});

onHide(() => {
  flushAutoSave();
});

onUnmounted(() => {
  flushAutoSave();
  clearSavedFadeTimer();
  if (focusTimer) {
    clearTimeout(focusTimer);
    focusTimer = null;
  }
});

const dateDisplay = computed(() => {
  const active = currentMemoId.value
    ? activeMemos.value.find((m) => m.id === currentMemoId.value)
    : null;
  const targetDate = new Date(active?.createdAt ?? Date.now());
  const month = targetDate.getMonth() + 1;
  const day = targetDate.getDate();
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const weekday = weekdays[targetDate.getDay()];
  const hours = String(targetDate.getHours()).padStart(2, '0');
  const minutes = String(targetDate.getMinutes()).padStart(2, '0');

  return {
    yearText: String(targetDate.getFullYear()),
    dayNumber: String(day).padStart(2, '0'),
    monthText: `${month}月`,
    weekdayText: weekday,
    timeText: active ? `${hours}:${minutes}` : '',
  };
});

const autoSaveText = computed(() => {
  if (saveState.value === 'saving') return '保存中...';
  if (saveState.value === 'saved') return '已保存';
  return '';
});

const canCreateNew = computed(() => draftText.value.trim().length > 0);
const tagNames = computed(() => allTags.value.map((t) => t.name));

const onSketchOpenChange = (open: boolean) => {
  isSketchOpen.value = open;
  if (open) {
    editorCtx?.blur?.();
    uni.hideKeyboard();
  }
};

const onToolbarKeyboardChange = (e?: { height?: number }) => {
  const h = e?.height ?? 0;
  if (h > 0) {
    hasOpenedKeyboardOnce = true;
  } else if (hasOpenedKeyboardOnce) {
    useKeyboardLift.value = false;
  }
};

const startEditing = () => {
  if (isSketchOpen.value) return;
  if (isIdleEmpty.value) {
    shouldAutoFocusOnReady = true;
    hasOpenedKeyboardOnce = false;
    useKeyboardLift.value = true;
    isIdleEmpty.value = false;
  }
  toolbarRef.value?.closePanel?.();
};

const closeToolbarPanel = () => {
  toolbarRef.value?.closePanel?.();
};

const keepEditing = () => {
  lastToolbarTouchAt = Date.now();
};

const onMemoEditorReady = (payload?: { eid?: string }) => {
  const eid = payload?.eid ?? 'hmMemoEditor';
  editorCtx = (editorStore.actions.getEditor(eid) as SvEditorContext | undefined) ?? null;
  editorStore.actions.setFormats({});
  if (editorCtx && draftText.value) {
    editorCtx.setContents({
      html: markdownToEditorHtml(draftText.value),
    });
  }
  if (shouldAutoFocusOnReady && editorCtx) {
    shouldAutoFocusOnReady = false;
    if (focusTimer) clearTimeout(focusTimer);
    focusTimer = setTimeout(() => {
      editorCtx?.focus?.();
    }, 240);
  }
};

const onSvEditorInput = (e: SvInputEvent) => {
  // 工具栏点击触发的格式变更（如待办/标题/分割线/撤销）也会伴随 input 事件，不因此误关面板
  if (Date.now() - lastToolbarTouchAt >= 450) {
    toolbarRef.value?.closePanel?.();
  }
  const html = e?.html ?? '';
  draftText.value = editorHtmlToMarkdown(html);
};

const onToolMoreItem = (e: SvMoreItemEvent) => {
  if (e?.name === 'clear') {
    uni.showModal({
      title: '提示',
      content: '确定要清空当前内容吗？',
      success: ({ confirm }) => {
        if (confirm) {
          editorCtx?.clear();
          editorStore.actions.setFormats({});
          draftText.value = '';
        }
      },
    });
  }
};

const onMoreItemConfirm = async (e: SvMoreItemEvent) => {
  if (e?.name === 'image') {
    await addImage(
      async () => {
        const images: Array<{ path: string }> = [];
        if (e.link) images.push({ path: e.link });
        if (e.file?.length) {
          let lastWarning = '';
          for (const f of e.file) {
            if (!f?.path) continue;
            const res = await uploadImageWithConfiguredHost(f.path);
            images.push({ path: res.url });
            if (res.warning) lastWarning = res.warning;
          }
          if (lastWarning) {
            uni.showToast({ title: lastWarning, icon: 'none', duration: 2200 });
          }
        }
        return images;
      },
      { srcFiled: 'path' }
    );
    toolbarRef.value?.closeMorePop?.();
    return;
  }

  if (e?.name === 'link' && e.link) {
    addLink({ link: e.link, text: e.text || e.link });
    toolbarRef.value?.closeMorePop?.();
    return;
  }

  if (e?.name === 'topic' && e.text) {
    addTopic({ topic: e.text, link: '' });
    toolbarRef.value?.closeMorePop?.();
  }
};

const handleNewMemo = () => {
  if (!canCreateNew.value) return;
  flushAutoSave();
  clearAutoSaveTimer();
  currentMemoId.value = null;
  memoRepository.saveActiveMemoId(null);
  draftText.value = '';
  memoRepository.saveDraft('');
  saveState.value = 'idle';
  editorStore.actions.setFormats({});
  editorCtx?.clear();
  setTimeout(() => {
    editorCtx?.focus?.();
  }, 60);
};

const goToHistory = () => {
  flushAutoSave();
  uni.navigateTo({ url: '/pages/history/index' });
};

const goToSettings = () => {
  flushAutoSave();
  uni.navigateTo({ url: '/pages/settings/index' });
};
</script>

<template>
  <view
    class="page-container h-screen flex flex-col box-border relative overflow-hidden"
    :class="isDark"
    style="background-color: var(--hm-bg-card); color: var(--hm-text-primary);"
  >
    <!-- 全屏输入画布容器：首次空态点击任意处触发变形动画进入编辑，之后全程保持编辑态 -->
    <view
      class="flex-1 flex flex-col relative px-5 pt-4 pb-24 overflow-hidden"
      @touchstart="closeToolbarPanel"
      @tap="startEditing"
    >
      <!-- 动态独立轨迹变形日期组件 -->
      <HeroDateHeader
        :year-text="dateDisplay.yearText"
        :day-number="dateDisplay.dayNumber"
        :month-text="dateDisplay.monthText"
        :weekday-text="dateDisplay.weekdayText"
        :time-text="dateDisplay.timeText"
        :is-idle-empty="isIdleEmpty"
        :weather="weatherInfo"
        :is-dark="isDark"
      />

      <!-- 右上角自动保存状态：瞬态平滑淡入淡出 -->
      <view
        class="absolute top-[22px] right-[20px] z-20 flex items-center gap-1.5 transition-opacity duration-300"
        :style="{
          opacity: saveState === 'idle' ? 0 : 1,
          pointerEvents: 'none',
        }"
      >
        <view
          class="w-1.5 h-1.5 rounded-full"
          :style="{
            backgroundColor:
              saveState === 'saving'
                ? 'var(--hm-color-brand)'
                : 'var(--hm-color-success)',
          }"
        />
        <text class="text-xs" style="color: var(--hm-text-muted);">
          {{ autoSaveText }}
        </text>
      </view>

      <!-- 编辑器主体：首次空态隐藏避免遮挡居中日期，进入编辑后常驻 -->
      <view
        v-if="!isIdleEmpty"
        class="absolute left-5 right-5 z-10 overflow-y-auto"
        style="top: 72px; bottom: calc(env(safe-area-inset-bottom) + 88px);"
      >
        <text
          v-if="!draftText.trim()"
          class="pointer-events-none absolute top-0 left-0 z-10 text-base leading-normal"
          style="color: var(--hm-text-sub); opacity: 0.65;"
        >
          随手记录此刻想法...
        </text>
        <MemoEditor
          eid="hmMemoEditor"
          :read-only="isSketchOpen"
          placeholder=""
          @ready="onMemoEditorReady"
          @focus="closeToolbarPanel"
          @touch="closeToolbarPanel"
          @input="onSvEditorInput"
        />
      </view>
    </view>

    <!-- 二合一智能灵动胶囊工具栏（首次空态居中，进入后落底向左挤出工具栏） -->
    <MemoToolbar
      ref="toolbarRef"
      :total-count="totalCount"
      :can-create-new="canCreateNew"
      :is-idle-empty="isIdleEmpty"
      :use-keyboard-lift="useKeyboardLift"
      :is-dark="isDark"
      :tags="tagNames"
      @keepEditing="keepEditing"
      @keyboardChange="onToolbarKeyboardChange"
      @sketchOpenChange="onSketchOpenChange"
      @toolMoreItem="onToolMoreItem"
      @moreItemConfirm="onMoreItemConfirm"
      @openSettings="goToSettings"
      @openHistory="goToHistory"
      @createNew="handleNewMemo"
    />
  </view>
</template>
