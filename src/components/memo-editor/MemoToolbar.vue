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

    <view
      v-if="!isIdleEmpty && curTool === 'more' && isShowPanel"
      class="hm-panel-card"
      @tap.stop
    >
      <template v-if="!subPanel">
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
      </template>

      <!-- 方案 2：在原悬浮卡片内原位切换二级面板（图片 / 标签 / 链接，无全屏灰遮罩） -->
      <view v-else class="hm-sub-panel">
        <view class="hm-sub-header">
          <view class="hm-sub-back" @tap.stop="backToMoreGrid">
            <text class="hm-sub-back-arrow">‹</text>
            <text>返回</text>
          </view>
          <text class="hm-sub-title">{{ subPanelTitle }}</text>
          <view
            v-if="subPanel !== 'topic'"
            class="hm-sub-confirm"
            @tap.stop="confirmSubPanel"
          >
            <text>确认</text>
          </view>
          <view v-else class="hm-sub-placeholder"></view>
        </view>

        <!-- 插入图片 -->
        <view v-if="subPanel === 'image'" class="hm-sub-form">
          <view class="hm-sub-row">
            <text class="hm-sub-label">本地</text>
            <view class="hm-sub-upload-btn" @tap.stop="selectSubImage">
              <text>+ 从相册选择图片</text>
            </view>
          </view>
          <view class="hm-sub-row">
            <text class="hm-sub-label">网址</text>
            <input
              v-model="imageForm.link"
              type="text"
              class="hm-sub-input"
              :adjust-position="false"
              placeholder="输入网络图片 URL（可选）"
              @focus="onSubInputFocus"
              @blur="onSubInputBlur"
            />
          </view>
        </view>

        <!-- 添加链接 -->
        <view v-if="subPanel === 'link'" class="hm-sub-form">
          <view class="hm-sub-row">
            <text class="hm-sub-label">地址</text>
            <input
              v-model="linkForm.link"
              type="text"
              class="hm-sub-input"
              :adjust-position="false"
              placeholder="https://..."
              @focus="onSubInputFocus"
              @blur="onSubInputBlur"
            />
          </view>
          <view class="hm-sub-row">
            <text class="hm-sub-label">文本</text>
            <input
              v-model="linkForm.text"
              type="text"
              class="hm-sub-input"
              :adjust-position="false"
              placeholder="显示文本（可选）"
              @focus="onSubInputFocus"
              @blur="onSubInputBlur"
            />
          </view>
        </view>

        <!-- 添加标签 -->
        <view v-if="subPanel === 'topic'" class="hm-sub-form">
          <view class="hm-sub-topic-row">
            <input
              v-model="customTag"
              type="text"
              class="hm-sub-input"
              :adjust-position="false"
              placeholder="输入新标签名（无需 #）"
              @focus="onSubInputFocus"
              @blur="onSubInputBlur"
              @confirm="confirmCustomTag"
            />
            <view class="hm-sub-insert-btn" @tap.stop="confirmCustomTag">插入</view>
          </view>
          <view v-if="tags.length > 0" class="hm-sub-tags">
            <view
              v-for="tag in tags"
              :key="tag"
              class="hm-sub-tag-chip"
              @tap.stop="onSelectTag(tag)"
            >
              #{{ tag }}
            </view>
          </view>
          <text v-else class="hm-sub-empty">
            暂无历史标签，可在上方输入后插入
          </text>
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
            @tap.stop="$emit('openSettings')"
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

<script>
/**
 * MemoToolbar 二合一智能灵动胶囊工具栏（方案 A，融合 FloatingDock 动效）
 */
import store from './editorStore.js'
import { toolList, styleToolList, moreToolList } from './editorTools.js'
import { addImage } from './editorUtils.js'
import { uploadImageWithConfiguredHost } from '@/services/imageHostService'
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
      subPanel: '',
      showPanel: false,
      showSketchModal: false,
      imageForm: { link: '', file: [] },
      linkForm: { link: '', text: '' },
      customTag: '',
      keyboardHeight: 0,
      maxKeyboardHeight: 0,
      baseWinHeight: 0,
      statusBarHeight: 0,
      isAndroid: false,
      keyboardLiftPx: 0,
      keyboardMeasureTimer: null,
      isDockHidden: false,
      holdIdleForFade: false,
      dockRevealFallbackTimer: null,
      idleBottomPx: 0,
      restBottomPx: 0,
      isSubInputFocused: false,
      subInputBlurTimer: null,
      lastTriggerAt: 0,
      flashCount: false,
      flashCountTimer: null
    }
  },
  computed: {
    formats() {
      return store.actions.getFormats()
    },
    subPanelTitle() {
      const target = this.moreToolList.find((item) => item.name === this.subPanel)
      return target ? target.title : ''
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
    computedBottomPx() {
      if (this.isIdleEmpty || this.holdIdleForFade) {
        return this.idleBottomPx
      }
      if (this.isSubInputFocused && this.keyboardHeight > 0) {
        return this.keyboardHeight + 12
      }
      if (this.keyboardLiftPx > 0) {
        return this.keyboardLiftPx + 12
      }
      return this.restBottomPx
    },
    dockPositionStyle() {
      // 空态居中展示（无键盘，位置稳定）
      if (this.isIdleEmpty) {
        return {
          bottom:
            this.idleBottomPx > 0
              ? `${this.idleBottomPx}px`
              : 'calc(env(safe-area-inset-bottom) + 37vh)',
          transition: 'bottom 0.36s cubic-bezier(0.16, 1, 0.3, 1)'
        }
      }
      // 淡出期间原地保持 idleBottomPx，绝不先跳到底部再淡出（透明度与缩放动效落在子元素 .hm-capsule-bar 上，不干扰外层测高）
      if (this.holdIdleForFade) {
        return {
          bottom:
            this.idleBottomPx > 0
              ? `${this.idleBottomPx}px`
              : 'calc(env(safe-area-inset-bottom) + 37vh)'
        }
      }
      // 仅二级面板 <input :adjust-position="false"> 聚焦时由 CSS 抬高
      if (this.isSubInputFocused && this.keyboardHeight > 0) {
        return {
          bottom: `${this.keyboardHeight + 12}px`,
          transition: 'bottom 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
        }
      }
      // 编辑态：原生已推起时保持 restBottomPx；未推起时仅补实测差额
      if (this.keyboardLiftPx > 0) {
        return {
          bottom: `${this.keyboardLiftPx + 12}px`
        }
      }
      return {
        bottom:
          this.restBottomPx > 0
            ? `${this.restBottomPx}px`
            : 'calc(env(safe-area-inset-bottom) + 16px)',
        transition:
          this.keyboardHeight > 0 || this.isDockHidden
            ? 'none'
            : 'bottom 0.36s cubic-bezier(0.16, 1, 0.3, 1)'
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
      if (this.isIdleEmpty || this.flashCount) {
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
    isIdleEmpty(newVal, oldVal) {
      if (oldVal && !newVal && this.keyboardHeight <= 0) {
        this.isDockHidden = true
        this.holdIdleForFade = true
        if (this.dockRevealFallbackTimer) {
          clearTimeout(this.dockRevealFallbackTimer)
        }
        this.dockRevealFallbackTimer = setTimeout(() => {
          this.dockRevealFallbackTimer = null
          this.holdIdleForFade = false
          this.$nextTick(() => {
            this.isDockHidden = false
          })
        }, 550)
      }
    },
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
    this.initLayoutMetrics()
    // #ifndef H5
    uni.onKeyboardHeightChange(this.keyboardChange)
    // #endif
  },
  unmounted() {
    if (this.flashCountTimer) {
      clearTimeout(this.flashCountTimer)
      this.flashCountTimer = null
    }
    if (this.subInputBlurTimer) {
      clearTimeout(this.subInputBlurTimer)
      this.subInputBlurTimer = null
    }
    if (this.keyboardMeasureTimer) {
      clearTimeout(this.keyboardMeasureTimer)
      this.keyboardMeasureTimer = null
    }
    if (this.dockRevealFallbackTimer) {
      clearTimeout(this.dockRevealFallbackTimer)
      this.dockRevealFallbackTimer = null
    }
    // #ifndef H5
    uni.offKeyboardHeightChange(this.keyboardChange)
    // #endif
  },
  methods: {
    handleCreateNew() {
      if (this.shouldIgnoreDuplicateTrigger()) return
      this.triggerCountFlash()
      this.$emit('createNew')
    },
    triggerCountFlash() {
      if (this.flashCountTimer) {
        clearTimeout(this.flashCountTimer)
      }
      this.flashCount = true
      this.flashCountTimer = setTimeout(() => {
        this.flashCount = false
        this.flashCountTimer = null
      }, 1600)
    },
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
            this.subPanel = ''
          } else {
            this.curTool = name
            this.subPanel = ''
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

      if (value === 'popup') {
        this.resetSubForms()
        this.subPanel = name
        return
      }

      // 一次性动作（清空等）统一收起当前卡片面板
      this.showPanel = false
      this.subPanel = ''
      this.$emit('toolMoreItem', { name, value })
    },
    backToMoreGrid() {
      this.subPanel = ''
      this.resetSubForms()
    },
    resetSubForms() {
      this.imageForm = { link: '', file: [] }
      this.linkForm = { link: '', text: '' }
      this.customTag = ''
    },
    selectSubImage() {
      uni.chooseImage({
        count: 9,
        sizeType: ['compressed'],
        success: (res) => {
          const paths = Array.isArray(res.tempFilePaths) ? res.tempFilePaths : []
          if (paths.length === 0) return
          this.$emit('moreItemConfirm', {
            name: 'image',
            link: '',
            file: paths.map((path) => ({ path }))
          })
          this.closePanel()
        }
      })
    },
    confirmCustomTag() {
      const clean = (this.customTag || '').trim().replace(/^#/, '')
      if (!clean) return
      this.onSelectTag(clean)
    },
    confirmSubPanel() {
      if (this.subPanel === 'image') {
        this.$emit('moreItemConfirm', { name: 'image', ...this.imageForm })
      } else if (this.subPanel === 'link') {
        this.$emit('moreItemConfirm', { name: 'link', ...this.linkForm })
      }
      this.closePanel()
    },
    async onSketchConfirm(tempFilePath) {
      if (!tempFilePath) return
      await this.$nextTick()
      await addImage(
        async () => {
          const res = await uploadImageWithConfiguredHost(tempFilePath)
          if (res.warning) {
            uni.showToast({ title: res.warning, icon: 'none', duration: 2200 })
          }
          return [{ path: res.url }]
        },
        { srcFiled: 'path' }
      )
    },
    onSelectTag(tag) {
      const clean = (tag || '').trim().replace(/^#/, '')
      if (!clean) return
      const editorCtx = this.getEditorCtx()
      if (editorCtx) {
        editorCtx.insertText({ text: ` #${clean} ` })
      }
      this.closePanel()
    },
    onSubInputFocus() {
      if (this.subInputBlurTimer) {
        clearTimeout(this.subInputBlurTimer)
        this.subInputBlurTimer = null
      }
      this.isSubInputFocused = true
    },
    onSubInputBlur() {
      if (this.subInputBlurTimer) {
        clearTimeout(this.subInputBlurTimer)
      }
      this.subInputBlurTimer = setTimeout(() => {
        this.isSubInputFocused = false
        this.subInputBlurTimer = null
      }, 80)
    },
    closePanel() {
      this.showPanel = false
      this.subPanel = ''
      this.isSubInputFocused = false
      this.resetSubForms()
    },
    initLayoutMetrics() {
      try {
        const info =
          typeof uni.getWindowInfo === 'function'
            ? uni.getWindowInfo()
            : uni.getSystemInfoSync?.()
        const dev =
          typeof uni.getDeviceInfo === 'function'
            ? uni.getDeviceInfo()
            : uni.getSystemInfoSync?.()
        const winH = info?.windowHeight ?? 0
        this.statusBarHeight = info?.statusBarHeight ?? 0
        this.isAndroid = dev?.platform === 'android'
        try {
          const savedMax = Number(uni.getStorageSync('hm_max_kb_height') || 0)
          if (Number.isFinite(savedMax) && savedMax > 0) {
            this.maxKeyboardHeight = savedMax
          }
        } catch {
          // ignore
        }
        const safeBottom =
          info?.safeAreaInsets?.bottom ??
          (info?.screenHeight && info?.safeArea?.bottom
            ? Math.max(0, info.screenHeight - info.safeArea.bottom)
            : 0)
        if (winH > 0) {
          this.baseWinHeight = winH
          this.idleBottomPx = Math.round(winH * 0.37) + safeBottom
          this.restBottomPx = 16 + safeBottom
        }
      } catch {
        // 忽略异常，回退默认 CSS 表达式
      }
    },
    keyboardChange(e) {
      const h = e?.height ?? 0
      this.keyboardHeight = h
      this.$emit('keyboardChange', e)
      if (this.keyboardMeasureTimer) {
        clearTimeout(this.keyboardMeasureTimer)
        this.keyboardMeasureTimer = null
      }
      if (this.dockRevealFallbackTimer) {
        clearTimeout(this.dockRevealFallbackTimer)
        this.dockRevealFallbackTimer = null
      }
      if (h <= 0) {
        this.keyboardLiftPx = 0
        this.holdIdleForFade = false
        this.isDockHidden = false
        return
      }
      if (h > this.maxKeyboardHeight) {
        this.maxKeyboardHeight = h
        try {
          uni.setStorageSync('hm_max_kb_height', h)
        } catch {
          // ignore
        }
      }
      if (this.isIdleEmpty || this.isSubInputFocused) {
        this.holdIdleForFade = false
        this.isDockHidden = false
        return
      }
      // 等待原生视口稳定后实测 rect.bottom + applied，先切到准确位置（仍隐藏）再淡入展示
      this.keyboardMeasureTimer = setTimeout(() => {
        this.keyboardMeasureTimer = null
        if (this.keyboardHeight <= 0 || this.isSubInputFocused) {
          this.holdIdleForFade = false
          this.isDockHidden = false
          return
        }
        const applied = this.computedBottomPx
        uni.createSelectorQuery()
          .in(this)
          .select('.hm-toolbar-wrap')
          .boundingClientRect((rect) => {
            const bottom = Math.round(rect?.bottom ?? -1)
            if (bottom > 0 && this.baseWinHeight > 0) {
              const nativePushed = Math.max(0, this.baseWinHeight - (bottom + applied))
              const remaining = Math.max(0, this.keyboardHeight - nativePushed)
              // 结合本地持久化记录的真实键盘高度，仅在 Android 少报（如 218 < 256）且未推起时补齐差额
              const deficit =
                remaining > 4 &&
                this.isAndroid &&
                nativePushed < 20 &&
                this.maxKeyboardHeight > this.keyboardHeight
                  ? Math.min(this.statusBarHeight, this.maxKeyboardHeight - this.keyboardHeight)
                  : 0
              this.keyboardLiftPx = remaining > 4 ? remaining + deficit : 0
            }
            this.holdIdleForFade = false
            this.$nextTick(() => {
              this.isDockHidden = false
            })
          })
          .exec()
      }, 180)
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
