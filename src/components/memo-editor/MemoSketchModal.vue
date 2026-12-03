<template>
  <view v-if="show" class="hm-sketch-overlay" @touchmove.stop.prevent>
    <!-- 顶部极简操作栏：取消 & 插入 -->
    <view class="hm-sketch-header">
      <view class="hm-sketch-btn" @tap.stop="handleCancel">取消</view>
      <text class="hm-sketch-title">手绘涂鸦</text>
      <view
        class="hm-sketch-btn hm-sketch-done"
        :class="{ 'hm-sketch-disabled': strokes.length === 0 || isExporting }"
        @tap.stop="handleConfirm"
      >
        {{ isExporting ? '生成中...' : '插入' }}
      </view>
    </view>

    <!-- 中间白底手绘板：抽屉展开时切换为同尺寸静态图供 overflow:hidden 安全裁剪，避免原生 canvas 溢出遮挡 -->
    <view class="hm-sketch-stage">
      <image
        v-if="snapshotUrl"
        :src="snapshotUrl"
        class="hm-sketch-snapshot"
        :style="canvasBoxStyle"
        mode="scaleToFill"
        @tap="closeActivePanel"
      />
      <canvas
        id="hmSketchCanvas"
        canvas-id="hmSketchCanvas"
        type="2d"
        class="hm-sketch-canvas"
        :style="canvasRenderStyle"
        disable-scroll
        @touchstart.stop.prevent="onTouchStart"
        @touchmove.stop.prevent="onTouchMove"
        @touchend.stop="onTouchEnd"
        @touchcancel.stop="onTouchEnd"
      />
      <view v-if="strokes.length === 0 && !isDrawing && !snapshotUrl" class="hm-sketch-hint">
        在此自由涂鸦或绘制图形
      </view>
    </view>

    <!-- 底部工具区：抽屉卡片在画布与胶囊之间平滑展开，绝不遮挡 -->
    <view class="hm-sketch-bottom">
      <!-- 平滑展开抽屉容器 -->
      <view class="hm-drawer-shell" :style="drawerShellStyle">
        <!-- 卡片 1：形状选择（直线 / 箭头 / 矩形 / 圆形） -->
        <view v-if="activePanel === 'shapes'" class="hm-sketch-popover" @tap.stop>
          <view class="hm-shape-grid">
            <view
              v-for="s in shapeOptions"
              :key="s.key"
              class="hm-shape-item"
              :class="{ 'hm-shape-active': activeTool === s.key }"
              @tap="selectShape(s.key)"
            >
              <image
                :src="activeTool === s.key ? shapeIcons[s.key].active : shapeIcons[s.key].normal"
                class="hm-shape-svg"
                mode="aspectFit"
              />
              <text class="hm-shape-label">{{ s.label }}</text>
            </view>
          </view>
        </view>

        <!-- 卡片 2：调色板（8色）+ 笔触粗细（3档） -->
        <view v-if="activePanel === 'palette'" class="hm-sketch-popover" @tap.stop>
          <view class="hm-palette-grid">
            <view
              v-for="c in colors"
              :key="c"
              class="hm-color-dot-wrap"
              :class="{ 'hm-dot-active': activeColor === c }"
              @tap="selectColor(c)"
            >
              <view class="hm-color-dot" :style="{ backgroundColor: c }"></view>
            </view>
          </view>

          <view class="hm-popover-divider"></view>

          <view class="hm-width-row">
            <view
              v-for="w in strokeWidths"
              :key="w.value"
              class="hm-width-pill"
              :class="{ 'hm-width-pill-active': activeWidth === w.value }"
              @tap="activeWidth = w.value"
            >
              <view
                class="hm-width-dot"
                :style="{
                  width: `${w.dotSize}px`,
                  height: `${w.dotSize}px`,
                  backgroundColor: activeWidth === w.value ? '#2563EB' : '#64748B',
                }"
              ></view>
              <text class="hm-width-label">{{ w.label }}</text>
            </view>
          </view>
        </view>

        <!-- 卡片 3：更多画布操作（重做 / 清空） -->
        <view v-if="activePanel === 'more'" class="hm-sketch-popover" @tap.stop>
          <view class="hm-more-grid">
            <view
              class="hm-shape-item"
              :class="{ 'hm-cap-disabled': redoStack.length === 0 }"
              @tap="handleRedoFromPanel"
            >
              <image :src="icons.redo" class="hm-shape-svg" mode="aspectFit" />
              <text class="hm-shape-label">重做一笔</text>
            </view>

            <view
              class="hm-shape-item"
              :class="{ 'hm-cap-disabled': strokes.length === 0 }"
              @tap="handleClearFromPanel"
            >
              <image :src="icons.trash" class="hm-shape-svg" mode="aspectFit" />
              <text class="hm-shape-label hm-clear-label">清空画布</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 底部极简 6 键胶囊：画笔 形状 橡皮 颜色球 | 撤销 ... -->
      <view class="hm-sketch-capsule-row">
        <view class="hm-sketch-capsule" @tap.stop>
          <view class="hm-capsule-group">
            <view
              class="hm-cap-btn"
              :class="{ 'hm-cap-btn-active': activeTool === 'pen' }"
              @tap="selectTool('pen')"
            >
              <image
                :src="activeTool === 'pen' ? icons.penActive : icons.pen"
                class="hm-cap-svg"
                mode="aspectFit"
              />
            </view>

            <view
              class="hm-cap-btn"
              :class="{ 'hm-cap-btn-active': isShapeTool || activePanel === 'shapes' }"
              @tap="togglePanel('shapes')"
            >
              <image
                :src="isShapeTool || activePanel === 'shapes' ? icons.shapesActive : icons.shapes"
                class="hm-cap-svg"
                mode="aspectFit"
              />
            </view>

            <view
              class="hm-cap-btn"
              :class="{ 'hm-cap-btn-active': activeTool === 'eraser' }"
              @tap="selectTool('eraser')"
            >
              <image
                :src="activeTool === 'eraser' ? icons.eraserActive : icons.eraser"
                class="hm-cap-svg"
                mode="aspectFit"
              />
            </view>

            <view
              class="hm-cap-btn"
              :class="{ 'hm-cap-btn-active': activePanel === 'palette' }"
              @tap="togglePanel('palette')"
            >
              <view
                class="hm-cap-color-ball"
                :style="{ backgroundColor: activeColor }"
              ></view>
            </view>
          </view>

          <view class="hm-cap-vdivider"></view>

          <view class="hm-capsule-group">
            <view
              class="hm-cap-btn"
              :class="{ 'hm-cap-disabled': strokes.length === 0 }"
              @tap="handleUndoStroke"
            >
              <image :src="icons.undo" class="hm-cap-svg" mode="aspectFit" />
            </view>

            <view
              class="hm-cap-btn"
              :class="{ 'hm-cap-btn-active': activePanel === 'more' }"
              @tap="togglePanel('more')"
            >
              <image
                :src="activePanel === 'more' ? icons.moreActive : icons.more"
                class="hm-cap-svg"
                mode="aspectFit"
              />
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import {
  getSketchIcon,
  getShapesIcon,
  getEraserIcon,
  getUndoIcon,
  getRedoIcon,
  getTrashIcon,
  getMoreIcon,
  getShapeLineIcon,
  getShapeArrowIcon,
  getShapeRectIcon,
  getShapeCircleIcon
} from '@/utils/iconUtil'

export default {
  name: 'MemoSketchModal',
  // #ifdef MP-WEIXIN
  options: {
    addGlobalClass: true,
    virtualHost: true,
    styleIsolation: 'shared'
  },
  // #endif
  props: {
    show: {
      type: Boolean,
      default: false
    },
    isDark: {
      type: String,
      default: 'light'
    }
  },
  emits: ['update:show', 'confirm'],
  data() {
    return {
      colors: [
        '#1E293B',
        '#64748B',
        '#2563EB',
        '#0EA5E9',
        '#10B981',
        '#F59E0B',
        '#EF4444',
        '#8B5CF6'
      ],
      strokeWidths: [
        { label: '细', value: 2.5, dotSize: 5 },
        { label: '中', value: 5.5, dotSize: 9 },
        { label: '粗', value: 10, dotSize: 13 }
      ],
      shapeOptions: [
        { key: 'line', label: '直线' },
        { key: 'arrow', label: '箭头' },
        { key: 'rect', label: '矩形' },
        { key: 'circle', label: '圆形' }
      ],
      activeTool: 'pen',
      activePanel: '',
      activeColor: '#1E293B',
      activeWidth: 2.5,
      isDrawing: false,
      isExporting: false,
      fixedCanvasWidth: 0,
      fixedCanvasHeight: 0,
      snapshotUrl: '',
      strokes: [],
      redoStack: []
    }
  },
  computed: {
    isShapeTool() {
      return ['line', 'arrow', 'rect', 'circle'].includes(this.activeTool)
    },
    canvasBoxStyle() {
      if (this.fixedCanvasWidth > 0 && this.fixedCanvasHeight > 0) {
        return {
          width: `${this.fixedCanvasWidth}px`,
          height: `${this.fixedCanvasHeight}px`
        }
      }
      return {
        width: '100%',
        height: '100%'
      }
    },
    canvasRenderStyle() {
      return {
        ...this.canvasBoxStyle,
        display: this.snapshotUrl ? 'none' : 'block'
      }
    },
    drawerShellStyle() {
      if (this.activePanel === 'palette') {
        return {
          maxHeight: '260rpx',
          opacity: 1,
          marginBottom: '16rpx',
          transition: 'all 0.26s cubic-bezier(0.16, 1, 0.3, 1)'
        }
      }
      if (this.activePanel === 'shapes' || this.activePanel === 'more') {
        return {
          maxHeight: '140rpx',
          opacity: 1,
          marginBottom: '16rpx',
          transition: 'all 0.26s cubic-bezier(0.16, 1, 0.3, 1)'
        }
      }
      return {
        maxHeight: '0px',
        opacity: 0,
        marginBottom: '0px',
        transition: 'all 0.22s cubic-bezier(0.16, 1, 0.3, 1)'
      }
    },
    icons() {
      const normal = this.isDark === 'dark' ? '#D4D4D8' : '#475569'
      const active = this.isDark === 'dark' ? '#60A5FA' : '#2563EB'
      const danger = '#EF4444'
      return {
        pen: getSketchIcon(normal),
        penActive: getSketchIcon(active),
        shapes: getShapesIcon(normal),
        shapesActive: getShapesIcon(active),
        eraser: getEraserIcon(normal),
        eraserActive: getEraserIcon(active),
        undo: getUndoIcon(normal),
        redo: getRedoIcon(normal),
        trash: getTrashIcon(danger),
        more: getMoreIcon(normal),
        moreActive: getMoreIcon(active)
      }
    },
    shapeIcons() {
      const normal = this.isDark === 'dark' ? '#E4E4E7' : '#334155'
      const active = this.isDark === 'dark' ? '#60A5FA' : '#2563EB'
      return {
        line: { normal: getShapeLineIcon(normal), active: getShapeLineIcon(active) },
        arrow: { normal: getShapeArrowIcon(normal), active: getShapeArrowIcon(active) },
        rect: { normal: getShapeRectIcon(normal), active: getShapeRectIcon(active) },
        circle: { normal: getShapeCircleIcon(normal), active: getShapeCircleIcon(active) }
      }
    }
  },
  watch: {
    show(val) {
      if (val) {
        this.strokes = []
        this.redoStack = []
        this.activeTool = 'pen'
        this.activePanel = ''
        this.isExporting = false
        this.fixedCanvasWidth = 0
        this.fixedCanvasHeight = 0
        this.snapshotUrl = ''
        this.$nextTick(() => {
          setTimeout(() => {
            this.initCanvas()
          }, 80)
        })
      }
    }
  },
  created() {
    this.canvasNode = null
    this.ctx = null
    this.canvasWidth = 0
    this.canvasHeight = 0
    this.canvasRect = null
    this.currentItem = null
  },
  methods: {
    initCanvas() {
      const query = uni.createSelectorQuery().in(this)
      query
        .select('#hmSketchCanvas')
        .fields({ node: true, size: true, rect: true })
        .exec((res) => {
          const info = res?.[0]
          if (!info || !info.node) return
          const canvas = info.node
          const dpr =
            (typeof uni.getWindowInfo === 'function'
              ? uni.getWindowInfo()?.pixelRatio
              : 2) || 2

          this.fixedCanvasWidth = info.width
          this.fixedCanvasHeight = info.height

          canvas.width = info.width * dpr
          canvas.height = info.height * dpr
          const ctx = canvas.getContext('2d')
          ctx.scale(dpr, dpr)
          ctx.lineCap = 'round'
          ctx.lineJoin = 'round'

          this.canvasNode = canvas
          this.ctx = ctx
          this.canvasWidth = info.width
          this.canvasHeight = info.height
          this.canvasRect = { left: info.left || 0, top: info.top || 0 }
          this.fillWhiteBackground()
        })
    },
    fillWhiteBackground() {
      if (!this.ctx) return
      this.ctx.save()
      this.ctx.fillStyle = '#FFFFFF'
      this.ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight)
      this.ctx.restore()
    },
    getPoint(e) {
      const touch = e?.touches?.[0] || e?.changedTouches?.[0]
      if (!touch) return null
      if (typeof touch.x === 'number' && typeof touch.y === 'number') {
        return { x: touch.x, y: touch.y }
      }
      const rect = this.canvasRect || { left: 0, top: 0 }
      return {
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top
      }
    },
    selectTool(tool) {
      this.activeTool = tool
      this.closeActivePanel()
    },
    closeActivePanel() {
      this.activePanel = ''
      this.snapshotUrl = ''
    },
    togglePanel(panel) {
      if (this.activePanel === panel) {
        this.closeActivePanel()
        return
      }
      if (!this.canvasNode) {
        this.activePanel = panel
        return
      }
      // 先截取当前画布为静态图，避免原生 canvas 突破 overflow:hidden 挡住下方抽屉
      uni.canvasToTempFilePath(
        {
          canvas: this.canvasNode,
          fileType: 'png',
          quality: 0.9,
          success: (res) => {
            this.snapshotUrl = res?.tempFilePath || ''
            this.activePanel = panel
          },
          fail: () => {
            this.activePanel = panel
          }
        },
        this
      )
    },
    selectShape(shapeKey) {
      this.activeTool = shapeKey
      this.closeActivePanel()
    },
    selectColor(c) {
      this.activeColor = c
      if (this.activeTool === 'eraser') {
        this.activeTool = 'pen'
      }
    },
    onTouchStart(e) {
      if (this.activePanel) {
        this.activePanel = ''
        return
      }
      if (!this.ctx) return
      const pt = this.getPoint(e)
      if (!pt) return
      this.isDrawing = true

      if (this.activeTool === 'pen' || this.activeTool === 'eraser') {
        const isEraser = this.activeTool === 'eraser'
        const color = isEraser ? '#FFFFFF' : this.activeColor
        const width = isEraser ? Math.max(this.activeWidth * 2.6, 14) : this.activeWidth
        this.currentItem = {
          kind: 'freehand',
          color,
          width,
          points: [pt]
        }
        this.ctx.beginPath()
        this.ctx.fillStyle = color
        this.ctx.arc(pt.x, pt.y, width / 2, 0, Math.PI * 2)
        this.ctx.fill()
      } else {
        this.currentItem = {
          kind: this.activeTool,
          color: this.activeColor,
          width: this.activeWidth,
          start: pt,
          end: pt
        }
      }
    },
    onTouchMove(e) {
      if (!this.isDrawing || !this.ctx || !this.currentItem) return
      const pt = this.getPoint(e)
      if (!pt) return

      if (this.currentItem.kind === 'freehand') {
        const pts = this.currentItem.points
        const last = pts[pts.length - 1]
        if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 1.5) return
        pts.push(pt)

        this.ctx.beginPath()
        this.ctx.strokeStyle = this.currentItem.color
        this.ctx.lineWidth = this.currentItem.width
        this.ctx.lineCap = 'round'
        this.ctx.lineJoin = 'round'

        if (pts.length >= 3) {
          const p1 = pts[pts.length - 2]
          const prevMid = {
            x: (pts[pts.length - 3].x + p1.x) / 2,
            y: (pts[pts.length - 3].y + p1.y) / 2
          }
          const curMid = {
            x: (p1.x + pt.x) / 2,
            y: (p1.y + pt.y) / 2
          }
          this.ctx.moveTo(prevMid.x, prevMid.y)
          this.ctx.quadraticCurveTo(p1.x, p1.y, curMid.x, curMid.y)
        } else {
          this.ctx.moveTo(last.x, last.y)
          this.ctx.lineTo(pt.x, pt.y)
        }
        this.ctx.stroke()
      } else {
        this.currentItem.end = pt
        this.redrawAll()
        this.drawItem(this.currentItem)
      }
    },
    onTouchEnd() {
      if (!this.isDrawing) return
      this.isDrawing = false
      if (this.currentItem) {
        if (this.currentItem.kind === 'freehand') {
          if (this.currentItem.points.length > 0) {
            this.strokes.push(this.currentItem)
            this.redoStack = []
          }
        } else {
          const dx = this.currentItem.end.x - this.currentItem.start.x
          const dy = this.currentItem.end.y - this.currentItem.start.y
          if (Math.hypot(dx, dy) >= 4) {
            this.strokes.push(this.currentItem)
            this.redoStack = []
          } else {
            this.redrawAll()
          }
        }
      }
      this.currentItem = null
    },
    drawItem(item) {
      if (!this.ctx || !item) return
      this.ctx.save()
      this.ctx.strokeStyle = item.color
      this.ctx.fillStyle = item.color
      this.ctx.lineWidth = item.width
      this.ctx.lineCap = 'round'
      this.ctx.lineJoin = 'round'

      if (item.kind === 'freehand') {
        const pts = item.points
        if (!pts.length) {
          this.ctx.restore()
          return
        }
        if (pts.length === 1) {
          this.ctx.beginPath()
          this.ctx.arc(pts[0].x, pts[0].y, item.width / 2, 0, Math.PI * 2)
          this.ctx.fill()
          this.ctx.restore()
          return
        }
        this.ctx.beginPath()
        this.ctx.moveTo(pts[0].x, pts[0].y)
        for (let i = 1; i < pts.length - 1; i += 1) {
          const midX = (pts[i].x + pts[i + 1].x) / 2
          const midY = (pts[i].y + pts[i + 1].y) / 2
          this.ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY)
        }
        const last = pts[pts.length - 1]
        this.ctx.lineTo(last.x, last.y)
        this.ctx.stroke()
      } else if (item.kind === 'line') {
        this.ctx.beginPath()
        this.ctx.moveTo(item.start.x, item.start.y)
        this.ctx.lineTo(item.end.x, item.end.y)
        this.ctx.stroke()
      } else if (item.kind === 'arrow') {
        const { start, end } = item
        const angle = Math.atan2(end.y - start.y, end.x - start.x)
        const headLen = Math.max(12, item.width * 2.8)
        this.ctx.beginPath()
        this.ctx.moveTo(start.x, start.y)
        this.ctx.lineTo(end.x, end.y)
        this.ctx.lineTo(
          end.x - headLen * Math.cos(angle - Math.PI / 6),
          end.y - headLen * Math.sin(angle - Math.PI / 6)
        )
        this.ctx.moveTo(end.x, end.y)
        this.ctx.lineTo(
          end.x - headLen * Math.cos(angle + Math.PI / 6),
          end.y - headLen * Math.sin(angle + Math.PI / 6)
        )
        this.ctx.stroke()
      } else if (item.kind === 'rect') {
        const x = Math.min(item.start.x, item.end.x)
        const y = Math.min(item.start.y, item.end.y)
        const w = Math.abs(item.end.x - item.start.x)
        const h = Math.abs(item.end.y - item.start.y)
        this.ctx.beginPath()
        this.ctx.strokeRect(x, y, w, h)
      } else if (item.kind === 'circle') {
        const cx = (item.start.x + item.end.x) / 2
        const cy = (item.start.y + item.end.y) / 2
        const rx = Math.abs(item.end.x - item.start.x) / 2
        const ry = Math.abs(item.end.y - item.start.y) / 2
        this.ctx.beginPath()
        this.ctx.ellipse(cx, cy, Math.max(rx, 1), Math.max(ry, 1), 0, 0, Math.PI * 2)
        this.ctx.stroke()
      }
      this.ctx.restore()
    },
    redrawAll() {
      this.fillWhiteBackground()
      this.strokes.forEach((s) => this.drawItem(s))
    },
    handleUndoStroke() {
      if (this.strokes.length === 0) return
      const popped = this.strokes.pop()
      if (popped) this.redoStack.push(popped)
      this.redrawAll()
    },
    handleRedoFromPanel() {
      if (this.redoStack.length === 0) return
      const restored = this.redoStack.pop()
      if (restored) this.strokes.push(restored)
      this.redrawAll()
      this.closeActivePanel()
    },
    handleClearFromPanel() {
      if (this.strokes.length === 0) return
      this.strokes = []
      this.redoStack = []
      this.fillWhiteBackground()
      this.closeActivePanel()
    },
    handleCancel() {
      this.$emit('update:show', false)
    },
    handleConfirm() {
      if (this.strokes.length === 0 || this.isExporting || !this.canvasNode) {
        return
      }
      this.isExporting = true
      uni.canvasToTempFilePath(
        {
          canvas: this.canvasNode,
          fileType: 'png',
          quality: 0.92,
          success: (res) => {
            this.isExporting = false
            if (res?.tempFilePath) {
              this.$emit('confirm', res.tempFilePath)
              this.$emit('update:show', false)
            }
          },
          fail: () => {
            this.isExporting = false
            uni.showToast({ title: '生成手绘图片失败', icon: 'none' })
          }
        },
        this
      )
    }
  }
}
</script>

<style lang="scss">
.hm-sketch-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1000;
  background-color: var(--hm-bg-page, #f8fafc);
  display: flex;
  flex-direction: column;
  padding-top: env(safe-area-inset-top);
  padding-bottom: calc(env(safe-area-inset-bottom) + 20rpx);
  box-sizing: border-box;
  pointer-events: auto;
}

.hm-sketch-header {
  height: 88rpx;
  padding: 0 32rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

.hm-sketch-title {
  font-size: 30rpx;
  font-weight: 600;
  color: var(--hm-text-primary, #1e293b);
}

.hm-sketch-btn {
  font-size: 28rpx;
  color: var(--hm-text-secondary, #64748b);
  padding: 10rpx 16rpx;
}

.hm-sketch-done {
  color: var(--hm-color-brand, #2563eb);
  font-weight: 600;
}

.hm-sketch-disabled {
  opacity: 0.4;
}

/* 裁剪窗口：随下方抽屉展开平滑收窄视野，内部 canvas 保持固定像素宽高不变形 */
.hm-sketch-stage {
  position: relative;
  flex: 1;
  min-height: 0;
  margin: 0 24rpx;
  border-radius: 32rpx;
  background-color: #ffffff;
  border: 1px solid var(--hm-border, #e2e8f0);
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
  overflow: hidden;
}

.hm-sketch-canvas,
.hm-sketch-snapshot {
  display: block;
}

.hm-sketch-hint {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  font-size: 28rpx;
  color: #cbd5e1;
  pointer-events: none;
}

/* 底部抽屉与胶囊区（正常文档流，不与 canvas 重叠） */
.hm-sketch-bottom {
  padding: 18rpx 24rpx 0;
  flex-shrink: 0;
}

.hm-drawer-shell {
  overflow: hidden;
}

.hm-sketch-popover {
  padding: 20rpx;
  border-radius: 32rpx;
  background-color: var(--hm-bg-card, #ffffff);
  border: 1px solid var(--hm-border, #e2e8f0);
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
  box-sizing: border-box;
}

.hm-shape-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14rpx;
}

.hm-more-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16rpx;
}

.hm-shape-item {
  height: 76rpx;
  border-radius: 20rpx;
  background-color: var(--hm-bg-sub, #f8fafc);
  border: 1px solid var(--hm-border-card, rgba(226, 232, 240, 0.7));
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  color: var(--hm-text-primary, #1e293b);
}

.hm-shape-active {
  background-color: var(--hm-color-brand-subtle, #eff6ff);
  color: var(--hm-color-brand, #2563eb);
  border-color: rgba(37, 99, 235, 0.28);
}

.hm-clear-label {
  color: var(--hm-color-danger, #ef4444);
}

.hm-shape-svg {
  width: 28rpx;
  height: 28rpx;
}

.hm-shape-label {
  font-size: 24rpx;
  font-weight: 500;
}

.hm-palette-grid {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  justify-items: center;
  gap: 12rpx;
}

.hm-color-dot-wrap {
  width: 52rpx;
  height: 52rpx;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid transparent;
}

.hm-dot-active {
  border-color: var(--hm-color-brand, #2563eb);
}

.hm-color-dot {
  width: 36rpx;
  height: 36rpx;
  border-radius: 999px;
}

.hm-popover-divider {
  width: 100%;
  height: 1px;
  margin: 18rpx 0;
  background-color: var(--hm-border, #e2e8f0);
  opacity: 0.65;
}

.hm-width-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14rpx;
}

.hm-width-pill {
  height: 68rpx;
  border-radius: 18rpx;
  background-color: var(--hm-bg-sub, #f8fafc);
  border: 1px solid var(--hm-border-card, rgba(226, 232, 240, 0.7));
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
}

.hm-width-pill-active {
  background-color: var(--hm-color-brand-subtle, #eff6ff);
  color: var(--hm-color-brand, #2563eb);
  border-color: rgba(37, 99, 235, 0.28);
}

.hm-width-dot {
  border-radius: 999px;
}

.hm-width-label {
  font-size: 24rpx;
  font-weight: 500;
}

/* 底部极简 6 键胶囊 */
.hm-sketch-capsule-row {
  display: flex;
  justify-content: center;
}

.hm-sketch-capsule {
  height: 100rpx;
  padding: 0 20rpx;
  border-radius: 999px;
  background-color: var(--hm-bg-card, #ffffff);
  border: 1px solid var(--hm-border, #e2e8f0);
  box-shadow: var(--hm-shadow-float, 0 6px 24px rgba(15, 23, 42, 0.08));
  display: flex;
  align-items: center;
  box-sizing: border-box;
}

.hm-capsule-group {
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.hm-cap-btn {
  width: 74rpx;
  height: 74rpx;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  &:active {
    background-color: var(--hm-bg-muted, #f1f5f9);
  }
}

.hm-cap-btn-active {
  background-color: var(--hm-color-brand-subtle, #eff6ff);
}

.hm-cap-svg {
  width: 40rpx;
  height: 40rpx;
}

.hm-cap-color-ball {
  width: 38rpx;
  height: 38rpx;
  border-radius: 999px;
  border: 2px solid #ffffff;
  box-shadow: 0 0 0 1.5px rgba(100, 116, 139, 0.35);
}

.hm-cap-vdivider {
  width: 1px;
  height: 34rpx;
  margin: 0 10rpx;
  background-color: var(--hm-border, #e2e8f0);
  flex-shrink: 0;
}

.hm-cap-disabled {
  opacity: 0.35;
}
</style>
