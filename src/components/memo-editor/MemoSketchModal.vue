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

<script setup lang="ts">
import { ref, computed, watch, nextTick, getCurrentInstance, onUnmounted } from 'vue';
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
  getShapeCircleIcon,
} from '@/utils/iconUtil';
import {
  drawSketchItem,
  type SketchCanvasContext,
  type SketchItem,
  type SketchPoint,
} from './sketchDrawUtil';

type SketchTool = 'pen' | 'eraser' | 'line' | 'arrow' | 'rect' | 'circle';
type SketchPanel = '' | 'palette' | 'shapes' | 'more';

interface Props {
  show?: boolean;
  isDark?: string;
}

defineOptions({
  name: 'MemoSketchModal',
  // #ifdef MP-WEIXIN
  options: {
    addGlobalClass: true,
    virtualHost: true,
    styleIsolation: 'shared',
  },
  // #endif
});

const props = withDefaults(defineProps<Props>(), {
  show: false,
  isDark: 'light',
});

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'confirm', tempFilePath: string): void;
}>();

const instance = getCurrentInstance();

const colors = [
  '#1E293B',
  '#64748B',
  '#2563EB',
  '#0EA5E9',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#8B5CF6',
];
const strokeWidths = [
  { label: '细', value: 2.5, dotSize: 5 },
  { label: '中', value: 5.5, dotSize: 9 },
  { label: '粗', value: 10, dotSize: 13 },
];
const shapeOptions: Array<{ key: 'line' | 'arrow' | 'rect' | 'circle'; label: string }> = [
  { key: 'line', label: '直线' },
  { key: 'arrow', label: '箭头' },
  { key: 'rect', label: '矩形' },
  { key: 'circle', label: '圆形' },
];

const activeTool = ref<SketchTool>('pen');
const activePanel = ref<SketchPanel>('');
const activeColor = ref('#1E293B');
const activeWidth = ref(2.5);
const isDrawing = ref(false);
const isExporting = ref(false);
const fixedCanvasWidth = ref(0);
const fixedCanvasHeight = ref(0);
const snapshotUrl = ref('');
const strokes = ref<SketchItem[]>([]);
const redoStack = ref<SketchItem[]>([]);

let canvasNode: unknown = null;
let ctx: (SketchCanvasContext & { fillRect: (x: number, y: number, w: number, h: number) => void; scale: (x: number, y: number) => void }) | null = null;
let canvasWidth = 0;
let canvasHeight = 0;
let canvasRect: { left: number; top: number } | null = null;
let currentItem: SketchItem | null = null;
let initTimer: ReturnType<typeof setTimeout> | null = null;

const isShapeTool = computed(() =>
  ['line', 'arrow', 'rect', 'circle'].includes(activeTool.value)
);

const canvasBoxStyle = computed(() => {
  if (fixedCanvasWidth.value > 0 && fixedCanvasHeight.value > 0) {
    return {
      width: `${fixedCanvasWidth.value}px`,
      height: `${fixedCanvasHeight.value}px`,
    };
  }
  return {
    width: '100%',
    height: '100%',
  };
});

const canvasRenderStyle = computed(() => ({
  ...canvasBoxStyle.value,
  display: snapshotUrl.value ? 'none' : 'block',
}));

const drawerShellStyle = computed(() => {
  if (activePanel.value === 'palette') {
    return {
      maxHeight: '260rpx',
      opacity: 1,
      marginBottom: '16rpx',
      transition: 'all 0.26s cubic-bezier(0.16, 1, 0.3, 1)',
    };
  }
  if (activePanel.value === 'shapes' || activePanel.value === 'more') {
    return {
      maxHeight: '140rpx',
      opacity: 1,
      marginBottom: '16rpx',
      transition: 'all 0.26s cubic-bezier(0.16, 1, 0.3, 1)',
    };
  }
  return {
    maxHeight: '0px',
    opacity: 0,
    marginBottom: '0px',
    transition: 'all 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
  };
});

const icons = computed(() => {
  const normal = props.isDark === 'dark' ? '#D4D4D8' : '#475569';
  const active = props.isDark === 'dark' ? '#60A5FA' : '#2563EB';
  return {
    pen: getSketchIcon(normal),
    penActive: getSketchIcon(active),
    shapes: getShapesIcon(normal),
    shapesActive: getShapesIcon(active),
    eraser: getEraserIcon(normal),
    eraserActive: getEraserIcon(active),
    undo: getUndoIcon(normal),
    redo: getRedoIcon(normal),
    trash: getTrashIcon('#EF4444'),
    more: getMoreIcon(normal),
    moreActive: getMoreIcon(active),
  };
});

const shapeIcons = computed(() => {
  const normal = props.isDark === 'dark' ? '#E4E4E7' : '#334155';
  const active = props.isDark === 'dark' ? '#60A5FA' : '#2563EB';
  return {
    line: { normal: getShapeLineIcon(normal), active: getShapeLineIcon(active) },
    arrow: { normal: getShapeArrowIcon(normal), active: getShapeArrowIcon(active) },
    rect: { normal: getShapeRectIcon(normal), active: getShapeRectIcon(active) },
    circle: { normal: getShapeCircleIcon(normal), active: getShapeCircleIcon(active) },
  };
});

const fillWhiteBackground = () => {
  if (!ctx) return;
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  ctx.restore();
};

const redrawAll = () => {
  fillWhiteBackground();
  strokes.value.forEach((item) => drawSketchItem(ctx, item));
};

const initCanvas = () => {
  const proxy = instance?.proxy;
  const query = proxy ? uni.createSelectorQuery().in(proxy) : uni.createSelectorQuery();
  query
    .select('#hmSketchCanvas')
    .fields({ node: true, size: true, rect: true }, () => {})
    .exec((res) => {
      const info = res?.[0] as
        | { node?: { width: number; height: number; getContext: (t: string) => typeof ctx }; width: number; height: number; left?: number; top?: number }
        | undefined;
      if (!info?.node) return;
      const canvas = info.node;
      const dpr = (typeof uni.getWindowInfo === 'function' ? uni.getWindowInfo()?.pixelRatio : 2) || 2;

      fixedCanvasWidth.value = info.width;
      fixedCanvasHeight.value = info.height;

      canvas.width = info.width * dpr;
      canvas.height = info.height * dpr;
      const context = canvas.getContext('2d');
      if (!context) return;
      context.scale(dpr, dpr);
      context.lineCap = 'round';
      context.lineJoin = 'round';

      canvasNode = canvas;
      ctx = context;
      canvasWidth = info.width;
      canvasHeight = info.height;
      canvasRect = { left: info.left ?? 0, top: info.top ?? 0 };
      fillWhiteBackground();
    });
};

watch(
  () => props.show,
  (val) => {
    if (val) {
      strokes.value = [];
      redoStack.value = [];
      activeTool.value = 'pen';
      activePanel.value = '';
      isExporting.value = false;
      fixedCanvasWidth.value = 0;
      fixedCanvasHeight.value = 0;
      snapshotUrl.value = '';
      nextTick(() => {
        if (initTimer) clearTimeout(initTimer);
        initTimer = setTimeout(() => {
          initTimer = null;
          initCanvas();
        }, 80);
      });
    }
  }
);

onUnmounted(() => {
  if (initTimer) {
    clearTimeout(initTimer);
    initTimer = null;
  }
});

interface TouchLike {
  x?: number;
  y?: number;
  clientX?: number;
  clientY?: number;
}

interface TouchEventLike {
  touches?: ArrayLike<TouchLike>;
  changedTouches?: ArrayLike<TouchLike>;
}

const getPoint = (e: TouchEventLike): SketchPoint | null => {
  const touch = e?.touches?.[0] ?? e?.changedTouches?.[0];
  if (!touch) return null;
  if (typeof touch.x === 'number' && typeof touch.y === 'number') {
    return { x: touch.x, y: touch.y };
  }
  const rect = canvasRect ?? { left: 0, top: 0 };
  return {
    x: (touch.clientX ?? 0) - rect.left,
    y: (touch.clientY ?? 0) - rect.top,
  };
};

const closeActivePanel = () => {
  activePanel.value = '';
  snapshotUrl.value = '';
};

const selectTool = (tool: SketchTool) => {
  activeTool.value = tool;
  closeActivePanel();
};

const togglePanel = (panel: Exclude<SketchPanel, ''>) => {
  if (activePanel.value === panel) {
    closeActivePanel();
    return;
  }
  if (!canvasNode) {
    activePanel.value = panel;
    return;
  }
  // 先截取当前画布为静态图，避免原生 canvas 突破 overflow:hidden 挡住下方抽屉
  uni.canvasToTempFilePath(
    {
      canvas: canvasNode as unknown as string,
      fileType: 'png',
      quality: 0.9,
      success: (res: { tempFilePath?: string }) => {
        snapshotUrl.value = res?.tempFilePath ?? '';
        activePanel.value = panel;
      },
      fail: () => {
        activePanel.value = panel;
      },
    } as unknown as Parameters<typeof uni.canvasToTempFilePath>[0],
    instance?.proxy
  );
};

const selectShape = (shapeKey: 'line' | 'arrow' | 'rect' | 'circle') => {
  activeTool.value = shapeKey;
  closeActivePanel();
};

const selectColor = (c: string) => {
  activeColor.value = c;
  if (activeTool.value === 'eraser') {
    activeTool.value = 'pen';
  }
};

const onTouchStart = (e: TouchEventLike) => {
  if (activePanel.value) {
    activePanel.value = '';
    return;
  }
  if (!ctx) return;
  const pt = getPoint(e);
  if (!pt) return;
  isDrawing.value = true;

  if (activeTool.value === 'pen' || activeTool.value === 'eraser') {
    const isEraser = activeTool.value === 'eraser';
    const color = isEraser ? '#FFFFFF' : activeColor.value;
    const width = isEraser ? Math.max(activeWidth.value * 2.6, 14) : activeWidth.value;
    currentItem = {
      kind: 'freehand',
      color,
      width,
      points: [pt],
    };
    ctx.beginPath();
    ctx.fillStyle = color;
    ctx.arc(pt.x, pt.y, width / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    currentItem = {
      kind: activeTool.value,
      color: activeColor.value,
      width: activeWidth.value,
      start: pt,
      end: pt,
    };
  }
};

const onTouchMove = (e: TouchEventLike) => {
  if (!isDrawing.value || !ctx || !currentItem) return;
  const pt = getPoint(e);
  if (!pt) return;

  if (currentItem.kind === 'freehand') {
    const pts = currentItem.points;
    const last = pts[pts.length - 1];
    if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 1.5) return;
    pts.push(pt);

    ctx.beginPath();
    ctx.strokeStyle = currentItem.color;
    ctx.lineWidth = currentItem.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (pts.length >= 3) {
      const p1 = pts[pts.length - 2];
      const prevMid = {
        x: (pts[pts.length - 3].x + p1.x) / 2,
        y: (pts[pts.length - 3].y + p1.y) / 2,
      };
      const curMid = {
        x: (p1.x + pt.x) / 2,
        y: (p1.y + pt.y) / 2,
      };
      ctx.moveTo(prevMid.x, prevMid.y);
      ctx.quadraticCurveTo(p1.x, p1.y, curMid.x, curMid.y);
    } else {
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
  } else {
    currentItem.end = pt;
    redrawAll();
    drawSketchItem(ctx, currentItem);
  }
};

const onTouchEnd = () => {
  if (!isDrawing.value) return;
  isDrawing.value = false;
  if (currentItem) {
    if (currentItem.kind === 'freehand') {
      if (currentItem.points.length > 0) {
        strokes.value.push(currentItem);
        redoStack.value = [];
      }
    } else {
      const dx = currentItem.end.x - currentItem.start.x;
      const dy = currentItem.end.y - currentItem.start.y;
      if (Math.hypot(dx, dy) >= 4) {
        strokes.value.push(currentItem);
        redoStack.value = [];
      } else {
        redrawAll();
      }
    }
  }
  currentItem = null;
};

const handleUndoStroke = () => {
  if (strokes.value.length === 0) return;
  const popped = strokes.value.pop();
  if (popped) redoStack.value.push(popped);
  redrawAll();
};

const handleRedoFromPanel = () => {
  if (redoStack.value.length === 0) return;
  const restored = redoStack.value.pop();
  if (restored) strokes.value.push(restored);
  redrawAll();
  closeActivePanel();
};

const handleClearFromPanel = () => {
  if (strokes.value.length === 0) return;
  strokes.value = [];
  redoStack.value = [];
  fillWhiteBackground();
  closeActivePanel();
};

const handleCancel = () => {
  emit('update:show', false);
};

const handleConfirm = () => {
  if (strokes.value.length === 0 || isExporting.value || !canvasNode) {
    return;
  }
  isExporting.value = true;
  uni.canvasToTempFilePath(
    {
      canvas: canvasNode as unknown as string,
      fileType: 'png',
      quality: 0.92,
      success: (res: { tempFilePath?: string }) => {
        isExporting.value = false;
        if (res?.tempFilePath) {
          emit('confirm', res.tempFilePath);
          emit('update:show', false);
        }
      },
      fail: () => {
        isExporting.value = false;
        uni.showToast({ title: '生成手绘图片失败', icon: 'none' });
      },
    } as unknown as Parameters<typeof uni.canvasToTempFilePath>[0],
    instance?.proxy
  );
};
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
