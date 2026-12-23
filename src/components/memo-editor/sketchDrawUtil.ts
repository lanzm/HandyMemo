export interface SketchPoint {
  x: number;
  y: number;
}

export interface SketchFreehandItem {
  kind: 'freehand';
  color: string;
  width: number;
  points: SketchPoint[];
}

export interface SketchShapeItem {
  kind: 'line' | 'arrow' | 'rect' | 'circle';
  color: string;
  width: number;
  start: SketchPoint;
  end: SketchPoint;
}

export type SketchItem = SketchFreehandItem | SketchShapeItem;

export interface SketchCanvasContext {
  save: () => void;
  restore: () => void;
  beginPath: () => void;
  moveTo: (x: number, y: number) => void;
  lineTo: (x: number, y: number) => void;
  quadraticCurveTo: (cpx: number, cpy: number, x: number, y: number) => void;
  arc: (x: number, y: number, r: number, start: number, end: number) => void;
  ellipse: (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    rot: number,
    start: number,
    end: number
  ) => void;
  stroke: () => void;
  fill: () => void;
  strokeRect: (x: number, y: number, w: number, h: number) => void;
  strokeStyle: string;
  fillStyle: string;
  lineWidth: number;
  lineCap: string;
  lineJoin: string;
}

/**
 * 在 2D Canvas 上绘制单个手绘笔迹或几何图形（纯函数，无 Vue 依赖）
 */
export function drawSketchItem(
  ctx: SketchCanvasContext | null,
  item: SketchItem | null | undefined
): void {
  if (!ctx || !item) return;

  ctx.save();
  ctx.strokeStyle = item.color;
  ctx.fillStyle = item.color;
  ctx.lineWidth = item.width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (item.kind === 'freehand') {
    const pts = item.points;
    if (!pts.length) {
      ctx.restore();
      return;
    }
    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, item.width / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i += 1) {
      const midX = (pts[i].x + pts[i + 1].x) / 2;
      const midY = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
  } else if (item.kind === 'line') {
    ctx.beginPath();
    ctx.moveTo(item.start.x, item.start.y);
    ctx.lineTo(item.end.x, item.end.y);
    ctx.stroke();
  } else if (item.kind === 'arrow') {
    const { start, end } = item;
    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    const headLen = Math.max(12, item.width * 2.8);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.lineTo(
      end.x - headLen * Math.cos(angle - Math.PI / 6),
      end.y - headLen * Math.sin(angle - Math.PI / 6)
    );
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(
      end.x - headLen * Math.cos(angle + Math.PI / 6),
      end.y - headLen * Math.sin(angle + Math.PI / 6)
    );
    ctx.stroke();
  } else if (item.kind === 'rect') {
    const x = Math.min(item.start.x, item.end.x);
    const y = Math.min(item.start.y, item.end.y);
    const w = Math.abs(item.end.x - item.start.x);
    const h = Math.abs(item.end.y - item.start.y);
    ctx.beginPath();
    ctx.strokeRect(x, y, w, h);
  } else if (item.kind === 'circle') {
    const cx = (item.start.x + item.end.x) / 2;
    const cy = (item.start.y + item.end.y) / 2;
    const rx = Math.abs(item.end.x - item.start.x) / 2;
    const ry = Math.abs(item.end.y - item.start.y) / 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(rx, 1), Math.max(ry, 1), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}
