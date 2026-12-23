<template>
  <view class="hm-toolbar-wrap" :style="dockPositionStyle">
    <!-- 样式面板 -->
    <toolbar-style-panel
      v-if="!isIdleEmpty && curTool === 'style' && isShowPanel"
      :inline-tools="inlineStyleTools"
      :block-tools="blockStyleTools"
      :is-format-active="isFormatActive"
      @select="onToolStyleItem"
    />

    <!-- 更多面板 + 二级原位表单 -->
    <toolbar-more-panel
      v-if="!isIdleEmpty && curTool === 'more' && isShowPanel"
      ref="morePanelRef"
      :insert-tools="moreInsertTools"
      :action-tools="moreActionTools"
      :sub-panel="subPanel"
      :tags="tags"
      :sketch-icon="iconSet.sketchPanel"
      :redo-icon="iconSet.redoPanel"
      @select-tool="onToolMoreItem"
      @back="backToMoreGrid"
      @confirm="onMoreItemConfirm"
      @select-tag="onSelectTag"
      @sub-input-focus="onSubInputFocus"
      @sub-input-blur="onSubInputBlur"
      @close="closePanel"
    />

    <!-- 二合一智能灵动胶囊岛 -->
    <view class="hm-dock-row">
      <view
        class="hm-capsule-bar"
        :style="{
          paddingLeft: isIdleEmpty ? '12px' : '10px',
          paddingRight: showNewBtn ? '7px' : '12px',
          transform: isDockHidden ? 'scale(0.82) translateY(8px)' : 'scale(1) translateY(0)',
          opacity: isDockHidden ? 0 : 1,
          transition: isDockHidden
            ? 'padding 0.36s cubic-bezier(0.16, 1, 0.3, 1), transform 0.12s cubic-bezier(0.4, 0, 1, 1), opacity 0.1s ease-out'
            : 'padding 0.36s cubic-bezier(0.16, 1, 0.3, 1), transform 0.32s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.22s ease-out',
        }"
        @tap.stop
      >
        <!-- 左侧：编辑工具栏（进入编辑态后平滑挤出） -->
        <view class="hm-tools-shell" :style="toolsShellStyle">
          <view class="hm-capsule-tools">
            <view
              v-for="item in toolList"
              :key="item.title"
              class="hm-capsule-btn"
              :class="{ 'hm-capsule-btn-active': isMainToolActive(item.name) }"
              hover-class="hm-btn-hover"
              :hover-start-time="0"
              :hover-stay-time="70"
              @touchend.stop.prevent="onTool(item.name)"
              @tap.stop="onTool(item.name)"
            >
              <image
                v-if="item.name === 'undo'"
                :src="iconSet.undo"
                class="hm-dock-svg"
                mode="aspectFit"
              />
              <image
                v-else-if="item.name === 'style'"
                :src="isMainToolActive('style') || hasActiveStyleFormat ? iconSet.aaActive : iconSet.aa"
                class="hm-dock-aa-svg"
                mode="aspectFit"
              />
              <image
                v-else-if="item.name === 'more'"
                :src="isMainToolActive('more') ? iconSet.moreActive : iconSet.more"
                class="hm-dock-svg"
                mode="aspectFit"
              />
            </view>
          </view>
          <view class="hm-capsule-divider"></view>
        </view>

        <!-- 右侧：设置 / 全部记录 + 空态计数 / 新建 -->
        <view class="hm-dock-actions">
          <view
            class="hm-dock-icon-btn"
            hover-class="hm-btn-hover"
            :hover-start-time="0"
            :hover-stay-time="70"
            @tap.stop="emit('openSettings')"
          >
            <image :src="iconSet.gear" class="hm-dock-svg" mode="aspectFit" />
          </view>

          <view v-if="isIdleEmpty" class="hm-dock-idle-divider"></view>

          <view
            class="hm-dock-history-btn"
            hover-class="hm-btn-hover"
            :hover-start-time="0"
            :hover-stay-time="70"
            :style="{
              paddingLeft: isIdleEmpty ? '10px' : '0px',
              paddingRight: isIdleEmpty ? '10px' : '0px',
              transition: 'padding 0.36s cubic-bezier(0.16, 1, 0.3, 1)',
            }"
            @tap.stop="emit('openHistory')"
          >
            <image :src="iconSet.cards" class="hm-dock-svg" mode="aspectFit" />
            <view class="hm-count-shell" :style="countBadgeStyle">
              <text class="hm-dock-count">{{ totalCount }}</text>
            </view>
          </view>

          <!-- 新建按钮：无内容时完全收起零占位，有内容时平滑挤出 -->
          <view
            class="hm-dock-new-btn"
            :style="newBtnStyle"
            @touchend.stop.prevent="handleCreateNew"
            @tap.stop="handleCreateNew"
          >
            <image :src="iconSet.plus" class="hm-dock-plus-svg" mode="aspectFit" />
            <text class="hm-dock-new-text">新建</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 手绘涂鸦画板 -->
    <memo-sketch-modal
      v-model:show="showSketchModal"
      :is-dark="isDark"
      @confirm="onSketchConfirm"
    />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, watch, toRef, nextTick, getCurrentInstance, onUnmounted } from 'vue';
import store from '@/components/memo-editor/editorStore.js';
import {
  toolList as rawToolList,
  styleToolList as rawStyleToolList,
  moreToolList as rawMoreToolList,
} from '@/components/memo-editor/editorTools.js';
import { addImage } from '@/components/memo-editor/editorUtils.js';
import { uploadImageWithConfiguredHost } from '@/services/imageHostService';
import {
  getGearIcon,
  getCardsIcon,
  getPlusIcon,
  getAaFormatIcon,
  getUndoIcon,
  getRedoIcon,
  getSketchIcon,
  getMoreIcon,
} from '@/utils/iconUtil';
import MemoSketchModal from './MemoSketchModal.vue';
import ToolbarStylePanel, { type StyleToolItem } from './ToolbarStylePanel.vue';
import ToolbarMorePanel, { type MoreToolItem } from './ToolbarMorePanel.vue';
import { useToolbarKeyboard } from './useToolbarKeyboard';

interface ToolbarEditorCtx {
  undo: () => void;
  redo: () => void;
  blur?: () => void;
  insertDivider: () => void;
  removeFormat: () => void;
  insertText: (opts: { text: string }) => void;
  format: (name: string, value?: string | number | boolean) => void;
}

interface MoreConfirmPayload {
  name: string;
  link?: string;
  text?: string;
  file?: Array<{ path: string }>;
}

interface Props {
  totalCount?: number;
  canCreateNew?: boolean;
  isIdleEmpty?: boolean;
  isDark?: string;
  tags?: string[];
}

defineOptions({
  name: 'MemoToolbar',
  // #ifdef MP-WEIXIN
  options: {
    addGlobalClass: true,
    virtualHost: true,
    styleIsolation: 'shared',
  },
  // #endif
});

const props = withDefaults(defineProps<Props>(), {
  totalCount: 0,
  canCreateNew: false,
  isIdleEmpty: true,
  isDark: 'light',
  tags: () => [],
});

const emit = defineEmits<{
  (e: 'toolMoreItem', item: MoreToolItem): void;
  (e: 'moreItemConfirm', payload: MoreConfirmPayload): void;
  (e: 'keyboardChange', payload: { height?: number }): void;
  (e: 'changeTool', tool: string): void;
  (e: 'tapTool', payload: { name: string }): void;
  (e: 'tapStyle', payload: { name: string; value?: string | number | boolean }): void;
  (e: 'openSettings'): void;
  (e: 'openHistory'): void;
  (e: 'createNew'): void;
  (e: 'keepEditing'): void;
  (e: 'sketchOpenChange', open: boolean): void;
}>();

const instance = getCurrentInstance();

const toolList = rawToolList as Array<{ title: string; name: string }>;
const styleToolList = rawStyleToolList as StyleToolItem[];
const moreToolList = rawMoreToolList as MoreToolItem[];

const curTool = ref('style');
const subPanel = ref('');
const showPanel = ref(false);
const showSketchModal = ref(false);
const isSubInputFocused = ref(false);
const flashCount = ref(false);
const morePanelRef = ref<{ resetForms?: () => void } | null>(null);

let subInputBlurTimer: ReturnType<typeof setTimeout> | null = null;
let flashCountTimer: ReturnType<typeof setTimeout> | null = null;
let lastTriggerAt = 0;

const isIdleEmptyRef = toRef(props, 'isIdleEmpty');

const { isDockHidden, dockPositionStyle } = useToolbarKeyboard({
  isIdleEmpty: isIdleEmptyRef,
  isSubInputFocused,
  getProxy: () => instance?.proxy,
  onKeyboardChange: (e) => emit('keyboardChange', e),
});

const formats = computed(() => store.actions.getFormats() as Record<string, unknown>);
const inlineStyleTools = computed(() => styleToolList.slice(0, 3));
const blockStyleTools = computed(() => styleToolList.slice(3));
const moreInsertTools = computed(() => moreToolList.slice(0, 3));
const moreActionTools = computed(() => moreToolList.slice(3));

const isFormatActive = (item: StyleToolItem): boolean => {
  if (!item || !formats.value) return false;
  if (item.name === 'header') {
    const val = formats.value.header;
    return Boolean(val) && val !== 'none';
  }
  if (item.name === 'blockquote') {
    return Boolean(formats.value.backgroundColor) && Number(formats.value.indent ?? 0) > 0;
  }
  return item.value !== undefined
    ? formats.value[item.name] === item.value
    : Boolean(formats.value[item.name]);
};

const hasActiveStyleFormat = computed(() =>
  styleToolList.some((item) => isFormatActive(item))
);
const isShowPanel = computed(() => !props.isIdleEmpty && Boolean(curTool.value) && showPanel.value);
const showNewBtn = computed(() => props.canCreateNew && !props.isIdleEmpty);
const isMainToolActive = (name: string) => isShowPanel.value && curTool.value === name;

const toolsShellStyle = computed(() => {
  if (!props.isIdleEmpty) {
    return {
      maxWidth: '160px',
      opacity: 1,
      pointerEvents: 'auto' as const,
      transition: 'all 0.36s cubic-bezier(0.16, 1, 0.3, 1)',
    };
  }
  return {
    maxWidth: '0px',
    opacity: 0,
    pointerEvents: 'none' as const,
    transition: 'all 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
  };
});

const countBadgeStyle = computed(() => {
  if (props.isIdleEmpty || flashCount.value) {
    return {
      maxWidth: '48px',
      opacity: 1,
      marginLeft: '6px',
      transition: 'all 0.36s cubic-bezier(0.16, 1, 0.3, 1)',
    };
  }
  return {
    maxWidth: '0px',
    opacity: 0,
    marginLeft: '0px',
    transition: 'all 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
  };
});

const newBtnStyle = computed(() => {
  if (showNewBtn.value) {
    return {
      maxWidth: '96px',
      opacity: 1,
      marginLeft: '4px',
      paddingLeft: '12px',
      paddingRight: '12px',
      transform: 'scale(1)',
      pointerEvents: 'auto' as const,
      transition: 'all 0.36s cubic-bezier(0.16, 1, 0.3, 1)',
    };
  }
  return {
    maxWidth: '0px',
    opacity: 0,
    marginLeft: '0px',
    paddingLeft: '0px',
    paddingRight: '0px',
    transform: 'scale(0.85)',
    pointerEvents: 'none' as const,
    transition: 'all 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
  };
});

const iconSet = computed(() => {
  const baseColor = props.isDark === 'dark' ? '#D4D4D8' : '#475569';
  const panelColor = props.isDark === 'dark' ? '#F4F4F5' : '#1E293B';
  const activeColor = props.isDark === 'dark' ? '#60A5FA' : '#2563EB';
  return {
    gear: getGearIcon(baseColor),
    cards: getCardsIcon(baseColor),
    plus: getPlusIcon('#FFFFFF'),
    aa: getAaFormatIcon(baseColor),
    aaActive: getAaFormatIcon(activeColor),
    undo: getUndoIcon(baseColor),
    redoPanel: getRedoIcon(panelColor),
    sketchPanel: getSketchIcon(panelColor),
    more: getMoreIcon(baseColor),
    moreActive: getMoreIcon(activeColor),
  };
});

const getEditorCtx = (): ToolbarEditorCtx | undefined => {
  const eid = store.actions.getEID();
  return store.actions.getEditor(eid) as ToolbarEditorCtx | undefined;
};

watch(curTool, (val) => {
  emit('changeTool', val);
});

watch(showSketchModal, (val) => {
  const open = Boolean(val);
  emit('sketchOpenChange', open);
  if (open) {
    getEditorCtx()?.blur?.();
    uni.hideKeyboard();
  }
});

onUnmounted(() => {
  if (flashCountTimer) {
    clearTimeout(flashCountTimer);
    flashCountTimer = null;
  }
  if (subInputBlurTimer) {
    clearTimeout(subInputBlurTimer);
    subInputBlurTimer = null;
  }
});

const shouldIgnoreDuplicateTrigger = (): boolean => {
  const now = Date.now();
  if (now - lastTriggerAt < 240) return true;
  lastTriggerAt = now;
  return false;
};

const triggerCountFlash = () => {
  if (flashCountTimer) clearTimeout(flashCountTimer);
  flashCount.value = true;
  flashCountTimer = setTimeout(() => {
    flashCount.value = false;
    flashCountTimer = null;
  }, 1600);
};

const handleCreateNew = () => {
  if (shouldIgnoreDuplicateTrigger()) return;
  triggerCountFlash();
  emit('createNew');
};

const onTool = (name: string) => {
  if (shouldIgnoreDuplicateTrigger()) return;
  emit('keepEditing');
  const editorCtx = getEditorCtx();
  if (!editorCtx || !name) return;

  emit('tapTool', { name });

  switch (name) {
    case 'undo':
      editorCtx.undo();
      break;
    case 'style':
    case 'more':
      if (isShowPanel.value && curTool.value === name) {
        showPanel.value = false;
        subPanel.value = '';
      } else {
        curTool.value = name;
        subPanel.value = '';
        showPanel.value = true;
      }
      break;
  }
};

const onToolStyleItem = (item: StyleToolItem) => {
  if (shouldIgnoreDuplicateTrigger()) return;
  emit('keepEditing');
  const { name, value } = item;
  if (!name) return;
  emit('tapStyle', { name, value });

  const editorCtx = getEditorCtx();
  if (!editorCtx) return;

  switch (name) {
    case 'divider':
      editorCtx.insertDivider();
      showPanel.value = false;
      break;
    case 'removeformat':
      uni.showModal({
        title: '提示',
        content: '是否清除当前选区样式？',
        success: ({ confirm }) => {
          if (confirm) editorCtx.removeFormat();
          showPanel.value = false;
        },
      });
      break;
    case 'header': {
      const raw = formats.value?.header;
      const activeTag =
        raw && raw !== 'none'
          ? typeof raw === 'number'
            ? `H${raw}`
            : String(raw).toUpperCase()
          : '';
      editorCtx.format('header', activeTag || 'H2');
      showPanel.value = false;
      break;
    }
    case 'blockquote': {
      const isQuoted =
        Boolean(formats.value?.backgroundColor) && Number(formats.value?.indent ?? 0) > 0;
      if (isQuoted) {
        editorCtx.format('indent', '-1');
        editorCtx.format('backgroundColor', false);
        editorCtx.format('color', false);
        editorCtx.format('marginTop', false);
        editorCtx.format('marginBottom', false);
      } else {
        const dark = props.isDark === 'dark';
        editorCtx.format('indent', '+1');
        editorCtx.format('backgroundColor', dark ? '#1E293B' : '#F1F5F9');
        editorCtx.format('color', dark ? '#94A3B8' : '#475569');
        editorCtx.format('marginTop', '6px');
        editorCtx.format('marginBottom', '6px');
      }
      showPanel.value = false;
      break;
    }
    default:
      editorCtx.format(name, value);
      showPanel.value = false;
      break;
  }
};

const onToolMoreItem = (item: MoreToolItem) => {
  if (shouldIgnoreDuplicateTrigger()) return;
  const { name, value } = item;
  if (!name) return;
  const editorCtx = getEditorCtx();

  if (name === 'sketch') {
    showPanel.value = false;
    editorCtx?.blur?.();
    uni.hideKeyboard();
    showSketchModal.value = true;
    return;
  }

  emit('keepEditing');
  if (name === 'undo' && editorCtx) {
    editorCtx.undo();
    return;
  }
  if (name === 'redo' && editorCtx) {
    editorCtx.redo();
    return;
  }
  if (value === 'popup') {
    morePanelRef.value?.resetForms?.();
    subPanel.value = name;
    return;
  }

  showPanel.value = false;
  subPanel.value = '';
  emit('toolMoreItem', item);
};

const backToMoreGrid = () => {
  subPanel.value = '';
  isSubInputFocused.value = false;
  morePanelRef.value?.resetForms?.();
};

const onMoreItemConfirm = (payload: MoreConfirmPayload) => {
  emit('moreItemConfirm', payload);
};

const onSketchConfirm = async (tempFilePath: string) => {
  if (!tempFilePath) return;
  await nextTick();
  await addImage(
    async () => {
      const res = await uploadImageWithConfiguredHost(tempFilePath);
      if (res.warning) {
        uni.showToast({ title: res.warning, icon: 'none', duration: 2200 });
      }
      return [{ path: res.url }];
    },
    { srcFiled: 'path' }
  );
};

const onSelectTag = (tag: string) => {
  const clean = tag.trim().replace(/^#/, '');
  if (!clean) return;
  getEditorCtx()?.insertText({ text: ` #${clean} ` });
  closePanel();
};

const onSubInputFocus = () => {
  if (subInputBlurTimer) {
    clearTimeout(subInputBlurTimer);
    subInputBlurTimer = null;
  }
  isSubInputFocused.value = true;
};

const onSubInputBlur = () => {
  if (subInputBlurTimer) clearTimeout(subInputBlurTimer);
  subInputBlurTimer = setTimeout(() => {
    isSubInputFocused.value = false;
    subInputBlurTimer = null;
  }, 80);
};

const closePanel = () => {
  showPanel.value = false;
  subPanel.value = '';
  isSubInputFocused.value = false;
  morePanelRef.value?.resetForms?.();
};

defineExpose({
  closePanel,
  closeMorePop: closePanel,
});
</script>

<style lang="scss">
@import './icons/iconfont.css';

.hm-toolbar-wrap {
  position: fixed;
  left: 0;
  right: 0;
  bottom: calc(env(safe-area-inset-bottom) + 16px);
  z-index: 30;
  padding: 0 24rpx;
  box-sizing: border-box;
  background-color: transparent;
  pointer-events: none;
}

/* 方案 1：语义分组轻卡片面板 */
.hm-panel-card {
  position: relative;
  margin-bottom: 22rpx;
  padding: 22rpx;
  border-radius: 36rpx;
  background-color: var(--hm-bg-card, #ffffff);
  border: 1px solid var(--hm-border, #e2e8f0);
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
  box-sizing: border-box;
  pointer-events: auto;
}

.hm-panel-divider {
  width: 100%;
  height: 1px;
  margin: 18rpx 0;
  background-color: var(--hm-border, #e2e8f0);
  opacity: 0.65;
}

.hm-panel-arrow {
  position: absolute;
  bottom: -10rpx;
  width: 18rpx;
  height: 18rpx;
  margin-left: -9rpx;
  background-color: var(--hm-bg-card, #ffffff);
  border-right: 1px solid var(--hm-border, #e2e8f0);
  border-bottom: 1px solid var(--hm-border, #e2e8f0);
  transform: rotate(45deg);
}

.hm-arrow-style {
  left: 34%;
}

.hm-arrow-more {
  left: 45%;
}

.hm-panel-grid {
  width: 100%;
  display: grid;
  gap: 14rpx;
  box-sizing: border-box;
}

.hm-panel-3col {
  grid-template-columns: repeat(3, 1fr);
}

.hm-style-item {
  height: 74rpx;
  padding: 0 16rpx;
  border-radius: 20rpx;
  background-color: var(--hm-bg-sub, #f8fafc);
  border: 1px solid var(--hm-border-card, rgba(226, 232, 240, 0.7));
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  color: var(--hm-text-primary, #1e293b);
  box-sizing: border-box;
  transition: all 0.15s ease;

  .iconfont {
    font-size: 28rpx;
  }

  &:active {
    opacity: 0.75;
  }
}

.hm-style-title {
  font-size: 25rpx;
  font-weight: 500;
}

.hm-panel-svg {
  width: 28rpx;
  height: 28rpx;
  flex-shrink: 0;
}

.hm-item-active {
  background-color: var(--hm-color-brand-subtle, #eff6ff);
  color: var(--hm-color-brand, #2563eb);
  border-color: rgba(37, 99, 235, 0.28);
}

.hm-more-danger {
  color: var(--hm-color-danger, #ef4444);
}

/* 居中对齐容器 */
.hm-dock-row {
  display: flex;
  justify-content: center;
  width: 100%;
}

/* 二合一胶囊主栏：自适应宽度，零冗余占位 */
.hm-capsule-bar {
  height: 46px;
  border-radius: 999px;
  background-color: var(--hm-bg-card, #ffffff);
  border: 1px solid var(--hm-border, #e2e8f0);
  box-shadow: var(--hm-shadow-float, 0 6px 24px rgba(15, 23, 42, 0.08));
  display: flex;
  align-items: center;
  box-sizing: border-box;
  pointer-events: auto;
}

.hm-tools-shell {
  display: flex;
  align-items: center;
  overflow: hidden;
  flex-shrink: 0;
}

.hm-capsule-tools {
  display: flex;
  align-items: center;
  gap: 2px;
}

.hm-capsule-btn {
  width: 36px;
  height: 36px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.15s ease, transform 0.12s ease;
}

.hm-capsule-btn-active {
  background-color: var(--hm-color-brand-subtle, #eff6ff);
}

/* 左侧工具栏与右侧原有功能的竖线分隔 */
.hm-capsule-divider {
  width: 1px;
  height: 18px;
  margin: 0 6px;
  background-color: var(--hm-border, #e2e8f0);
  flex-shrink: 0;
}

/* 右侧原有胶囊岛功能区 */
.hm-dock-actions {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.hm-dock-icon-btn,
.hm-dock-history-btn {
  height: 36px;
  min-width: 36px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.15s ease, transform 0.12s ease;
}

.hm-btn-hover {
  background-color: var(--hm-bg-pill, #f1f5f9) !important;
  transform: scale(0.92);
}

.hm-dock-idle-divider {
  width: 1px;
  height: 18px;
  margin: 0 4px;
  background-color: var(--hm-border, #e2e8f0);
}

.hm-dock-svg {
  width: 21px;
  height: 21px;
  flex-shrink: 0;
}

.hm-dock-aa-svg {
  width: 24px;
  height: 21px;
  flex-shrink: 0;
}

.hm-count-shell {
  overflow: hidden;
  white-space: nowrap;
}

.hm-dock-count {
  font-size: 14px;
  font-weight: 600;
  color: var(--hm-text-secondary, #64748b);
}

/* 新建按钮：图标 + 新建文字，平滑挤出动画 */
.hm-dock-new-btn {
  height: 38px;
  border-radius: 999px;
  background-color: var(--hm-color-brand, #2563eb);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  overflow: hidden;
  white-space: nowrap;
  flex-shrink: 0;

  &:active {
    transform: scale(0.95);
  }
}

.hm-dock-plus-svg {
  width: 17px;
  height: 17px;
  flex-shrink: 0;
}

.hm-dock-new-text {
  font-size: 14px;
  font-weight: 600;
  color: #ffffff;
  white-space: nowrap;
  line-height: 1;
}

/* 方案 2：胶囊上方原位切换二级面板 */
.hm-sub-panel {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}

.hm-sub-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 14rpx;
  border-bottom: 1px solid var(--hm-border-subtle, #f1f5f9);
}

.hm-sub-back {
  height: 54rpx;
  padding: 0 18rpx;
  border-radius: 14rpx;
  background-color: var(--hm-bg-list-card, #f1f5f9);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4rpx;
  font-size: 24rpx;
  font-weight: 500;
  color: var(--hm-text-secondary, #475569);
  transition: transform 0.12s ease, opacity 0.12s ease;

  &:active {
    opacity: 0.7;
    transform: scale(0.95);
  }
}

.hm-sub-back-arrow {
  font-size: 30rpx;
  line-height: 1;
  margin-top: -2rpx;
}

.hm-sub-title {
  font-size: 28rpx;
  font-weight: 600;
  color: var(--hm-text-primary, #1e293b);
}

.hm-sub-confirm {
  height: 54rpx;
  padding: 0 22rpx;
  border-radius: 14rpx;
  background-color: var(--hm-color-brand-subtle, #eff6ff);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 24rpx;
  font-weight: 600;
  color: var(--hm-color-brand, #2563eb);
  transition: transform 0.12s ease, opacity 0.12s ease;

  &:active {
    opacity: 0.72;
    transform: scale(0.95);
  }
}

.hm-sub-placeholder {
  width: 96rpx;
}

.hm-sub-form {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.hm-sub-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.hm-sub-label {
  width: 64rpx;
  font-size: 25rpx;
  font-weight: 500;
  color: var(--hm-text-secondary, #64748b);
  flex-shrink: 0;
}

.hm-sub-input {
  flex: 1;
  height: 68rpx;
  padding: 0 22rpx;
  box-sizing: border-box;
  border-radius: 14rpx;
  background-color: var(--hm-bg-list-card, #f8fafc);
  border: 1px solid var(--hm-border-subtle, #e2e8f0);
  font-size: 26rpx;
  color: var(--hm-text-primary, #1e293b);
}

.hm-sub-upload-btn {
  flex: 1;
  height: 68rpx;
  padding: 0 24rpx;
  box-sizing: border-box;
  border-radius: 14rpx;
  background-color: var(--hm-color-brand-subtle, #eff6ff);
  border: 1px dashed rgba(37, 99, 235, 0.32);
  color: var(--hm-color-brand, #2563eb);
  font-size: 26rpx;
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.12s ease, opacity 0.12s ease;

  &:active {
    opacity: 0.75;
    transform: scale(0.98);
  }
}

.hm-sub-topic-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.hm-sub-insert-btn {
  height: 68rpx;
  padding: 0 26rpx;
  border-radius: 14rpx;
  background-color: var(--hm-color-brand-subtle, #eff6ff);
  color: var(--hm-color-brand, #2563eb);
  font-size: 26rpx;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: transform 0.12s ease, opacity 0.12s ease;

  &:active {
    opacity: 0.72;
    transform: scale(0.95);
  }
}

.hm-sub-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  max-height: 180rpx;
  overflow-y: auto;
}

.hm-sub-tag-chip {
  padding: 10rpx 22rpx;
  border-radius: 14rpx;
  background-color: var(--hm-bg-list-card, #f8fafc);
  border: 1px solid var(--hm-border-subtle, #e2e8f0);
  font-size: 24rpx;
  color: var(--hm-text-secondary, #475569);
  transition: transform 0.12s ease, opacity 0.12s ease;

  &:active {
    opacity: 0.7;
    transform: scale(0.95);
  }
}

.hm-sub-empty {
  font-size: 24rpx;
  color: var(--hm-text-muted, #94a3b8);
  padding: 4rpx 0;
}
</style>
