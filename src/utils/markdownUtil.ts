import type { InlineSegment, MemoItem, ParsedLine } from '@/types/memo';

const TAG_REGEX = /(?:^|\s)#([^\s#.,!?;:，。！？；：()（）[\]【】]+)/g;
const TODO_LINE_REGEX = /^(\s*[-*]\s+\[)([ xX])(\]\s*)(.*)$/;
const QUOTE_LINE_REGEX = /^\s*>\s?(.*)$/;
const LIST_LINE_REGEX = /^\s*[-*]\s+(.*)$/;
const IMAGE_LINE_REGEX = /^\s*!\[([^\]]*)\]\(([^)\s]+)\)\s*$/;
const INLINE_FORMAT_REGEX = /\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`/g;

/**
 * 解析行内 **加粗**、*斜体*、`代码` 片段
 */
export function parseInlineSegments(text: string): InlineSegment[] {
  if (!text) return [];
  const segments: InlineSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null = null;
  INLINE_FORMAT_REGEX.lastIndex = 0;

  while ((match = INLINE_FORMAT_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: text.slice(lastIndex, match.index), bold: false });
    }
    if (match[1] !== undefined) {
      segments.push({ text: match[1], bold: true });
    } else if (match[2] !== undefined) {
      segments.push({ text: match[2], bold: false, italic: true });
    } else if (match[3] !== undefined) {
      segments.push({ text: match[3], bold: false, code: true });
    }
    lastIndex = INLINE_FORMAT_REGEX.lastIndex;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), bold: false });
  }
  return segments;
}

/**
 * 从 Markdown 正文中提取去重后的 #标签 列表
 */
export function extractTags(content: string): string[] {
  const tags = new Set<string>();
  let match: RegExpExecArray | null = null;
  TAG_REGEX.lastIndex = 0;
  while ((match = TAG_REGEX.exec(content)) !== null) {
    const tag = match[1]?.trim();
    if (tag) {
      tags.add(tag);
    }
  }
  return Array.from(tags);
}

/**
 * 将正文按行解析为待办、引用、列表与普通文本行
 */
export function parseMemoLines(content: string): ParsedLine[] {
  const lines = content.split(/\r?\n/);
  return lines.map((raw, index) => {
    const imageMatch = IMAGE_LINE_REGEX.exec(raw);
    if (imageMatch) {
      return {
        index,
        raw,
        kind: 'image',
        checked: false,
        text: imageMatch[1] ?? '',
        imageUrl: imageMatch[2] ?? '',
        segments: [],
      };
    }

    const todoMatch = TODO_LINE_REGEX.exec(raw);
    if (todoMatch) {
      const text = todoMatch[4] ?? '';
      return {
        index,
        raw,
        kind: 'todo',
        checked: todoMatch[2].toLowerCase() === 'x',
        text,
        segments: parseInlineSegments(text),
      };
    }

    const quoteMatch = QUOTE_LINE_REGEX.exec(raw);
    if (quoteMatch) {
      const text = quoteMatch[1] ?? '';
      return {
        index,
        raw,
        kind: 'quote',
        checked: false,
        text,
        segments: parseInlineSegments(text),
      };
    }

    const listMatch = LIST_LINE_REGEX.exec(raw);
    if (listMatch) {
      const text = listMatch[1] ?? '';
      return {
        index,
        raw,
        kind: 'list',
        checked: false,
        text,
        segments: parseInlineSegments(text),
      };
    }

    return {
      index,
      raw,
      kind: 'text',
      checked: false,
      text: raw,
      segments: parseInlineSegments(raw),
    };
  });
}

/**
 * 切换指定行的待办勾选状态（- [ ] <-> - [x]）
 */
export function toggleTodoAtLine(content: string, lineIndex: number): string {
  const lines = content.split(/\r?\n/);
  const target = lines[lineIndex];
  if (target === undefined) {
    return content;
  }
  const match = TODO_LINE_REGEX.exec(target);
  if (!match) {
    return content;
  }
  const nextMark = match[2].toLowerCase() === 'x' ? ' ' : 'x';
  lines[lineIndex] = `${match[1]}${nextMark}${match[3]}${match[4] ?? ''}`;
  return lines.join('\n');
}

/**
 * 判断正文中是否包含未完成待办
 */
export function hasPendingTodos(content: string): boolean {
  return parseMemoLines(content).some((line) => line.kind === 'todo' && !line.checked);
}

/**
 * 统计正文中未完成待办数量
 */
export function countPendingTodos(content: string): number {
  return parseMemoLines(content).filter((line) => line.kind === 'todo' && !line.checked).length;
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

/**
 * 格式化标准日期时间（YYYY-MM-DD HH:mm）
 */
export function formatDateTime(timestamp: number): string {
  const d = new Date(timestamp);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/**
 * 格式化友好相对时间
 */
export function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  if (diff < 60_000) return '刚刚';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`;

  const target = new Date(timestamp);
  const today = new Date();
  const isSameDay =
    target.getFullYear() === today.getFullYear() &&
    target.getMonth() === today.getMonth() &&
    target.getDate() === today.getDate();

  if (isSameDay) {
    return `今天 ${pad2(target.getHours())}:${pad2(target.getMinutes())}`;
  }

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const isYesterday =
    target.getFullYear() === yesterday.getFullYear() &&
    target.getMonth() === yesterday.getMonth() &&
    target.getDate() === yesterday.getDate();

  if (isYesterday) {
    return `昨天 ${pad2(target.getHours())}:${pad2(target.getMinutes())}`;
  }

  if (target.getFullYear() === today.getFullYear()) {
    return `${target.getMonth() + 1}月${target.getDate()}日 ${pad2(target.getHours())}:${pad2(target.getMinutes())}`;
  }

  return formatDateTime(timestamp);
}

/**
 * 将灵感列表导出为通用标准 Markdown 文本
 */
export function exportMemosToMarkdown(memos: MemoItem[]): string {
  if (memos.length === 0) {
    return '# HandyMemo 导出\n\n暂无记录。\n';
  }
  const sections = memos.map((memo) => {
    const header = `## ${formatDateTime(memo.createdAt)}${memo.isPinned ? ' 📌' : ''}`;
    const body = memo.content.trim();
    return `${header}\n\n${body}\n`;
  });
  return `# HandyMemo 灵感与待办导出\n\n导出时间：${formatDateTime(Date.now())}\n共 ${memos.length} 条记录\n\n---\n\n${sections.join('\n---\n\n')}`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function unescapeHtml(str: string): string {
  return str
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

function inlineMdToHtml(text: string): string {
  let html = escapeHtml(text);
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  html = html.replace(/~~(.+?)~~/g, '<del>$1</del>');
  return html;
}

/**
 * 将 Markdown 正文转换为微信小程序 <editor> 可加载的富文本 HTML
 */
export function markdownToEditorHtml(md: string): string {
  if (!md) return '';
  const lines = md.split(/\r?\n/);
  const parts: string[] = [];

  for (const raw of lines) {
    const imageMatch = IMAGE_LINE_REGEX.exec(raw);
    if (imageMatch) {
      const src = imageMatch[2] ?? '';
      if (src) {
        parts.push(`<p><img src="${src}" /></p>`);
        continue;
      }
    }

    const todoMatch = TODO_LINE_REGEX.exec(raw);
    if (todoMatch) {
      const checked = todoMatch[2].toLowerCase() === 'x';
      const inner = inlineMdToHtml(todoMatch[4] ?? '');
      parts.push(`<ul data-checked="${checked}"><li>${inner || '<br>'}</li></ul>`);
      continue;
    }

    const quoteMatch = QUOTE_LINE_REGEX.exec(raw);
    if (quoteMatch) {
      const inner = inlineMdToHtml(quoteMatch[1] ?? '');
      parts.push(`<blockquote>${inner || '<br>'}</blockquote>`);
      continue;
    }

    const headerMatch = /^#{1,3}\s+(.*)$/.exec(raw);
    if (headerMatch) {
      const inner = inlineMdToHtml(headerMatch[1] ?? '');
      parts.push(`<h2>${inner || '<br>'}</h2>`);
      continue;
    }

    const listMatch = LIST_LINE_REGEX.exec(raw);
    if (listMatch) {
      const inner = inlineMdToHtml(listMatch[1] ?? '');
      parts.push(`<ul><li>${inner || '<br>'}</li></ul>`);
      continue;
    }

    const orderedMatch = /^\s*\d+\.\s+(.*)$/.exec(raw);
    if (orderedMatch) {
      const inner = inlineMdToHtml(orderedMatch[1] ?? '');
      parts.push(`<ol><li>${inner || '<br>'}</li></ol>`);
      continue;
    }

    if (/^\s*---\s*$/.test(raw)) {
      parts.push('<hr>');
      continue;
    }

    const imgMatch = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(raw.trim());
    if (imgMatch) {
      const src = escapeHtml(imgMatch[2] ?? '');
      const alt = escapeHtml(imgMatch[1] ?? 'image');
      parts.push(`<p><img src="${src}" alt="${alt}"></p>`);
      continue;
    }

    const inner = inlineMdToHtml(raw);
    parts.push(`<p>${inner || '<br>'}</p>`);
  }

  return parts.join('');
}

function inlineHtmlToMd(html: string): string {
  let md = html;
  md = md.replace(/<img[^>]*src=["']([^"']+)["'][^>]*>/gi, '![image]($1)');
  md = md.replace(/<hr\s*\/?>/gi, '\n---\n');
  md = md.replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**');
  md = md.replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*');
  md = md.replace(/<(del|s|strike)[^>]*>([\s\S]*?)<\/\1>/gi, '~~$2~~');
  md = md.replace(/<br\s*\/?>/gi, '');
  md = md.replace(/<[^>]+>/g, '');
  return unescapeHtml(md);
}

/**
 * 将微信小程序 <editor> 输出的 HTML 还原为干净的 Markdown 文本
 */
export function editorHtmlToMarkdown(html: string): string {
  if (!html) return '';
  let text = html;

  // 先处理待办列表（<ul data-checked="..."><li>...</li></ul> 或 <li data-checked="...">）
  text = text.replace(
    /<ul[^>]*data-checked="(true|false)"[^>]*>([\s\S]*?)<\/ul>/gi,
    (_m, checked: string, inner: string) => {
      const mark = checked === 'true' ? 'x' : ' ';
      return inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_lm, liInner: string) => {
        return `- [${mark}] ${inlineHtmlToMd(liInner)}\n`;
      });
    }
  );

  text = text.replace(
    /<li[^>]*data-checked="(true|false)"[^>]*>([\s\S]*?)<\/li>/gi,
    (_m, checked: string, liInner: string) => {
      const mark = checked === 'true' ? 'x' : ' ';
      return `- [${mark}] ${inlineHtmlToMd(liInner)}\n`;
    }
  );

  // 普通无序列表
  text = text.replace(/<ul[^>]*>([\s\S]*?)<\/ul>/gi, (_m, inner: string) => {
    return inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_lm, liInner: string) => {
      return `- ${inlineHtmlToMd(liInner)}\n`;
    });
  });

  // 有序列表
  text = text.replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (_m, inner: string) => {
    let idx = 0;
    return inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_lm, liInner: string) => {
      idx += 1;
      return `${idx}. ${inlineHtmlToMd(liInner)}\n`;
    });
  });

  // 标题
  text = text.replace(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi, (_m, inner: string) => {
    return `## ${inlineHtmlToMd(inner)}\n`;
  });

  // 引用
  text = text.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_m, inner: string) => {
    return `> ${inlineHtmlToMd(inner)}\n`;
  });

  // 段落与 div
  text = text.replace(/<(p|div)[^>]*>([\s\S]*?)<\/\1>/gi, (_m, _tag: string, inner: string) => {
    return `${inlineHtmlToMd(inner)}\n`;
  });

  // 清理剩余标签并规范换行
  text = inlineHtmlToMd(text);
  return text.replace(/\n+$/, '');
}
