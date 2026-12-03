<template>
  <view class="hm-toolbar-wrap" :style="dockPositionStyle">
    <!-- 方案 1：语义分组轻卡片面板（样式 / 更多）+ 底部对准指示三角 -->
    <view v-if="!isIdleEmpty && curTool === 'style' && isShowPanel" class="hm-panel-card" @tap.stop>
      <!-- 第一组：行内样式（粗体 / 斜体 / 删除线） -->
      <view class="hm-panel-grid hm-panel-3col">
        <view
          v-for="item in inlineStyleTools"
          :key="item.title"
          class="hm-style-item"
          :class="{ 'hm-item-active': isFormatActive(item) }"
          @touchend.stop.prevent="onToolStyleItem(item)"
          @tap.stop="onToolStyleItem(item)"
        >
          <text class="iconfont" :class="item.icon"></text>
          <text class="hm-style-title">{{ item.title }}</text>
        </view>
      </view>

      <view class="hm-panel-divider"></view>

      <!-- 第二组：块级格式（3×3） -->
      <view class="hm-panel-grid hm-panel-3col">
        <view
          v-for="item in blockStyleTools"
          :key="item.title"
          class="hm-style-item"
          :class="{ 'hm-item-active': isFormatActive(item) }"
          @touchend.stop.prevent="onToolStyleItem(item)"
          @tap.stop="onToolStyleItem(item)"
        >
          <text class="iconfont" :class="item.icon"></text>
          <text class="hm-style-title">{{ item.title }}</text>
        </view>
      </view>
      <view class="hm-panel-arrow hm-arrow-style"></view>
    </view>

    <view v-if="!isIdleEmpty && curTool === 'more' && isShowPanel" class="hm-panel-card" @tap.stop>
      <!-- 第一组：内容插入（图片 / 手绘 / 标签） -->
      <view class="hm-panel-grid hm-panel-3col">
        <view
          v-for="item in moreInsertTools"
          :key="item.title"
          class="hm-style-item"
          @touchend.stop.prevent="onToolMoreItem(item)"
          @tap.stop="onToolMoreItem(item)"
        >
          <image
            v-if="item.name === 'sketch'"
            :src="iconSet.sketchPanel"
            class="hm-panel-svg"
            mode="aspectFit"
          />
          <text v-else class="iconfont" :class="item.icon"></text>
          <text class="hm-style-title">{{ item.title }}</text>
        </view>
      </view>

      <view class="hm-panel-divider"></view>

      <!-- 第二组：历史与清理（链接 / 重做 / 清空） -->
      <view class="hm-panel-grid hm-panel-3col">
        <view
          v-for="item in moreActionTools"
          :key="item.title"
          class="hm-style-item"
          :class="{ 'hm-more-danger': item.name === 'clear' }"
          @touchend.stop.prevent="onToolMoreItem(item)"
          @tap.stop="onToolMoreItem(item)"
        >
          <image
            v-if="item.name === 'redo'"
            :src="iconSet.redoPanel"
            class="hm-panel-svg"
            mode="aspectFit"
          />
          <text v-else class="iconfont" :class="item.icon"></text>
          <text class="hm-style-title">{{ item.title }}</text>
        </view>
      </view>
      <view class="hm-panel-arrow hm-arrow-more"></view>
    </view>

    <!-- 二合一智能灵动胶囊岛：首次空态居中，进入后落底向左挤出工具栏 -->
    <view class="hm-dock-row">
      <view
        class="hm-capsule-bar"
        :style="{
          paddingLeft: isIdleEmpty ? '12px' : '10px',
          paddingRight: showNewBtn ? '7px' : '12px',
          transition: 'padding 0.36s cubic-bezier(0.16, 1, 0.3, 1)',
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
          <view class="hm-dock-icon-btn" @tap.stop="$emit('openSettings')">
            <image :src="iconSet.gear" class="hm-dock-svg" mode="aspectFit" />
          </view>

          <view v-if="isIdleEmpty" class="hm-dock-idle-divider"></view>

          <view
            class="hm-dock-history-btn"
            :style="{
              paddingLeft: isIdleEmpty ? '10px' : '0px',
              paddingRight: isIdleEmpty ? '10px' : '0px',
            }"
            @tap.stop="$emit('openHistory')"
          >
            <image :src="iconSet.cards" class="hm-dock-svg" mode="aspectFit" />
            <view class="hm-count-shell" :style="countBadgeStyle">
              <text class="hm-dock-count">{{ totalCount }}</text>
            </view>
          </view>

          <!-- 新建按钮：无内容时完全收起零占位，有内容时平滑挤出（图标 + 新建文字） -->
          <view
            class="hm-dock-new-btn"
            :style="newBtnStyle"
            @tap.stop="$emit('createNew')"
          >
            <image :src="iconSet.plus" class="hm-dock-plus-svg" mode="aspectFit" />
            <text class="hm-dock-new-text">新建</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 扩展弹窗（网络图片 / 链接 / 标签库） -->
    <memo-editor-modal
      v-model:show="showMorePop"
      :tool-name="curMoreTool"
      :tags="tags"
      @confirm="moreItemConfirm"
      @selectTag="onSelectTag"
    />

    <!-- 手绘涂鸦画板 -->
    <memo-sketch-modal
      v-model:show="showSketchModal"
      :is-dark="isDark"
      @confirm="onSketchConfirm"
    />
  </view>
</template>

<script>
/**
 * MemoToolbar 二合一智能灵动胶囊工具栏（方案 A，融合 FloatingDock 动效）
 */
import store from './editorStore.js'
import { toolList, styleToolList, moreToolList } from './editorTools.js'
import { addImage } from './editorUtils.js'
import {
  getGearIcon,
  getCardsIcon,
  getPlusIcon,
  getAaFormatIcon,
  getUndoIcon,
  getRedoIcon,
  getSketchIcon,
  getMoreIcon
} from '@/utils/iconUtil'
import MemoEditorModal from './MemoEditorModal.vue'
import MemoSketchModal from './MemoSketchModal.vue'

export default {
  name: 'MemoToolbar',
  // #ifdef MP-WEIXIN
  options: {
    addGlobalClass: true,
    virtualHost: true,
    styleIsolation: 'shared'
  },
  // #endif
  components: {
    MemoEditorModal,
    MemoSketchModal
  },
  props: {
    totalCount: {
      type: Number,
      default: 0
    },
    canCreateNew: {
      type: Boolean,
      default: false
    },
    isIdleEmpty: {
      type: Boolean,
      default: true
    },
    isDark: {
      type: String,
      default: 'light'
    },
    tags: {
      type: Array,
      default: () => []
    }
  },
  emits: [
    'toolMoreItem',
    'moreItemConfirm',
    'keyboardChange',
    'changeMorePop',
    'changeTool',
    'tapTool',
    'tapStyle',
    'openSettings',
    'openHistory',
    'createNew',
    'keepEditing',
    'sketchOpenChange'
  ],
  data() {
    return {
      toolList,
      styleToolList,
      moreToolList,
      curTool: 'style',
      showPanel: false,
      showMorePop: false,
      showSketchModal: false,
      curMoreTool: '',
      keyboardHeight: 0,
      lastTriggerAt: 0
    }
  },
  computed: {
    formats() {
      return store.actions.getFormats()
    },
    inlineStyleTools() {
      return this.styleToolList.slice(0, 3)
    },
    blockStyleTools() {
      return this.styleToolList.slice(3)
    },
    moreInsertTools() {
      return this.moreToolList.slice(0, 3)
    },
    moreActionTools() {
      return this.moreToolList.slice(3)
    },
    hasActiveStyleFormat() {
      if (!this.formats) return false
      return this.styleToolList.some((item) => this.isFormatActive(item))
    },
    isShowPanel() {
      if (this.isIdleEmpty || !this.curTool) return false
      return this.showPanel
    },
    showNewBtn() {
      return this.canCreateNew && !this.isIdleEmpty
    },
    dockPositionStyle() {
      if (this.isIdleEmpty) {
        return {
          bottom: 'calc(env(safe-area-inset-bottom) + 37vh)',
          transition: 'bottom 0.44s cubic-bezier(0.16, 1, 0.3, 1)'
        }
      }
      return {
        bottom: 'calc(env(safe-area-inset-bottom) + 16px)',
        transition: 'bottom 0.44s cubic-bezier(0.16, 1, 0.3, 1)'
      }
    },
    toolsShellStyle() {
      if (!this.isIdleEmpty) {
        return {
          maxWidth: '160px',
          opacity: 1,
          pointerEvents: 'auto',
          transition: 'all 0.36s cubic-bezier(0.16, 1, 0.3, 1)'
        }
      }
      return {
        maxWidth: '0px',
        opacity: 0,
        pointerEvents: 'none',
        transition: 'all 0.28s cubic-bezier(0.16, 1, 0.3, 1)'
      }
    },
    countBadgeStyle() {
      if (this.isIdleEmpty) {
        return {
          maxWidth: '48px',
          opacity: 1,
          marginLeft: '6px',
          transition: 'all 0.36s cubic-bezier(0.16, 1, 0.3, 1)'
        }
      }
      return {
        maxWidth: '0px',
        opacity: 0,
        marginLeft: '0px',
        transition: 'all 0.28s cubic-bezier(0.16, 1, 0.3, 1)'
      }
    },
    newBtnStyle() {
      if (this.showNewBtn) {
        return {
          maxWidth: '96px',
          opacity: 1,
          marginLeft: '4px',
          paddingLeft: '12px',
          paddingRight: '12px',
          transform: 'scale(1)',
          pointerEvents: 'auto',
          transition: 'all 0.36s cubic-bezier(0.16, 1, 0.3, 1)'
        }
      }
      return {
        maxWidth: '0px',
        opacity: 0,
        marginLeft: '0px',
        paddingLeft: '0px',
        paddingRight: '0px',
        transform: 'scale(0.85)',
        pointerEvents: 'none',
        transition: 'all 0.28s cubic-bezier(0.16, 1, 0.3, 1)'
      }
    },
    iconSet() {
      const baseColor = this.isDark === 'dark' ? '#D4D4D8' : '#475569'
      const panelColor = this.isDark === 'dark' ? '#F4F4F5' : '#1E293B'
      const activeColor = this.isDark === 'dark' ? '#60A5FA' : '#2563EB'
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
        moreActive: getMoreIcon(activeColor)
      }
    }
  },
  watch: {
    curTool(newVal) {
      this.$emit('changeTool', newVal)
    },
    showSketchModal(newVal) {
      const open = Boolean(newVal)
      this.$emit('sketchOpenChange', open)
      if (open) {
        const editorCtx = this.getEditorCtx()
        if (editorCtx && typeof editorCtx.blur === 'function') {
          editorCtx.blur()
        }
        uni.hideKeyboard()
      }
    }
  },
  mounted() {
    // #ifndef H5
    uni.onKeyboardHeightChange(this.keyboardChange)
    // #endif
  },
  unmounted() {
    // #ifndef H5
    uni.offKeyboardHeightChange(this.keyboardChange)
    // #endif
  },
  methods: {
    shouldIgnoreDuplicateTrigger() {
      const now = Date.now()
      if (now - this.lastTriggerAt < 240) {
        return true
      }
      this.lastTriggerAt = now
      return false
    },
    onKeepEditing() {
      this.$emit('keepEditing')
    },
    getEditorCtx() {
      const eid = store.actions.getEID()
      return store.actions.getEditor(eid)
    },
    isFormatActive(item) {
      if (!item || !this.formats) return false
      if (item.name === 'header') {
        const val = this.formats.header
        return Boolean(val) && val !== 'none'
      }
      if (item.name === 'blockquote') {
        return Boolean(this.formats.backgroundColor) && Number(this.formats.indent ?? 0) > 0
      }
      return item.value ? this.formats[item.name] === item.value : Boolean(this.formats[item.name])
    },
    isMainToolActive(name) {
      return this.isShowPanel && this.curTool === name
    },
    onTool(name) {
      if (this.shouldIgnoreDuplicateTrigger()) return
      this.$emit('keepEditing')
      const editorCtx = this.getEditorCtx()
      if (!editorCtx || !name) return

      this.$emit('tapTool', { name })

      switch (name) {
        case 'undo':
          editorCtx.undo()
          break
        case 'style':
        case 'more':
          if (this.isShowPanel && this.curTool === name) {
            this.showPanel = false
          } else {
            this.curTool = name
            this.showPanel = true
          }
          break
      }
    },
    onToolStyleItem(item) {
      if (this.shouldIgnoreDuplicateTrigger()) return
      this.$emit('keepEditing')
      const { name, value } = item || {}
      if (!name) return
      this.$emit('tapStyle', { name, value })

      const editorCtx = this.getEditorCtx()
      if (!editorCtx) return

      switch (name) {
        case 'divider':
          editorCtx.insertDivider()
          this.showPanel = false
          break
        case 'removeformat':
          uni.showModal({
            title: '提示',
            content: '是否清除当前选区样式？',
            success: ({ confirm }) => {
              if (confirm) {
                editorCtx.removeFormat()
              }
              this.showPanel = false
            }
          })
          break
        case 'header': {
          // 微信小程序 <editor> 通过再次传入当前标题级别（如 'H2'）来取消标题
          const raw = this.formats?.header
          const activeTag =
            raw && raw !== 'none'
              ? typeof raw === 'number'
                ? `H${raw}`
                : String(raw).toUpperCase()
              : ''
          editorCtx.format('header', activeTag || 'H2')
          this.showPanel = false
          break
        }
        case 'blockquote': {
          // 微信小程序 <editor> 原生不支持 blockquote，使用缩进 + 浅底色 + 段落间距模拟引用块
          const isQuoted =
            Boolean(this.formats?.backgroundColor) && Number(this.formats?.indent ?? 0) > 0
          if (isQuoted) {
            editorCtx.format('indent', '-1')
            editorCtx.format('backgroundColor', false)
            editorCtx.format('color', false)
            editorCtx.format('marginTop', false)
            editorCtx.format('marginBottom', false)
          } else {
            const dark = this.isDark === 'dark'
            editorCtx.format('indent', '+1')
            editorCtx.format('backgroundColor', dark ? '#1E293B' : '#F1F5F9')
            editorCtx.format('color', dark ? '#94A3B8' : '#475569')
            editorCtx.format('marginTop', '6px')
            editorCtx.format('marginBottom', '6px')
          }
          this.showPanel = false
          break
        }
        default:
          editorCtx.format(name, value)
          this.showPanel = false
          break
      }
    },
    onToolMoreItem(item) {
      if (this.shouldIgnoreDuplicateTrigger()) return
      const { name, value } = item || {}
      if (!name) return
      const editorCtx = this.getEditorCtx()

      if (name === 'sketch') {
        this.showPanel = false
        if (editorCtx && typeof editorCtx.blur === 'function') {
          editorCtx.blur()
        }
        uni.hideKeyboard()
        this.showSketchModal = true
        return
      }
      this.$emit('keepEditing')
      if (name === 'undo' && editorCtx) {
        editorCtx.undo()
        return
      }
      if (name === 'redo' && editorCtx) {
        editorCtx.redo()
        return
      }

      // 一次性动作（弹窗/清空）统一收起当前卡片面板，避免双层弹窗叠加
      this.showPanel = false
      this.curMoreTool = name
      if (value === 'popup') {
        this.showMorePop = true
        this.$emit('changeMorePop', true)
      }
      this.$emit('toolMoreItem', { name, value })
    },
    moreItemConfirm(e) {
      this.$emit('moreItemConfirm', e)
    },
    async onSketchConfirm(tempFilePath) {
      if (!tempFilePath) return
      await this.$nextTick()
      await addImage(async () => [{ path: tempFilePath }], { srcFiled: 'path' })
    },
    onSelectTag(tag) {
      const clean = (tag || '').trim().replace(/^#/, '')
      if (!clean) return
      const editorCtx = this.getEditorCtx()
      if (editorCtx) {
        editorCtx.insertText({ text: ` #${clean} ` })
      }
      this.closeMorePop()
    },
    closePanel() {
      this.showPanel = false
    },
    closeMorePop() {
      this.showMorePop = false
      this.$emit('changeMorePop', false)
    },
    keyboardChange(e) {
      this.keyboardHeight = e?.height ?? 0
      this.$emit('keyboardChange', e)
    }
  }
}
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
  height: 52px;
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
  width: 38px;
  height: 38px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.15s ease;

  &:active {
    background-color: var(--hm-bg-muted, #f1f5f9);
  }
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
  height: 40px;
  min-width: 38px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;

  &:active {
    opacity: 0.65;
  }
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
</style>
