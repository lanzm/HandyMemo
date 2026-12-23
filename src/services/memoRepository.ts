import type { MemoItem } from '@/types/memo';
import { extractTags } from '@/utils/markdownUtil';

const MEMOS_STORAGE_KEY = 'hm_memos_v1';
const DRAFT_STORAGE_KEY = 'hm_draft_v1';
const ACTIVE_MEMO_ID_KEY = 'hm_active_memo_id_v1';

/**
 * 生成本地唯一 ID（不依赖外部库，避免多端同步时自增 ID 冲突）
 */
function generateId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  return `${ts}-${rand}`;
}

function readAllRaw(): MemoItem[] {
  try {
    const raw = uni.getStorageSync(MEMOS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return Array.isArray(parsed) ? (parsed as MemoItem[]) : [];
  } catch (err) {
    console.error('Failed to read memos from storage:', err);
    return [];
  }
}

function writeAllRaw(items: MemoItem[]): void {
  try {
    uni.setStorageSync(MEMOS_STORAGE_KEY, items);
  } catch (err) {
    console.error('Failed to write memos to storage:', err);
    throw err;
  }
}

function sortActive(items: MemoItem[]): MemoItem[] {
  return [...items].sort((a, b) => {
    if (a.isPinned !== b.isPinned) {
      return a.isPinned ? -1 : 1;
    }
    return b.createdAt - a.createdAt;
  });
}

export const TRASH_RETENTION_DAYS = 30;
const TRASH_RETENTION_MS = TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000;

export function getTrashRemainingDays(deletedAt?: number): number {
  if (!deletedAt) return TRASH_RETENTION_DAYS;
  const remainingMs = deletedAt + TRASH_RETENTION_MS - Date.now();
  return Math.max(0, Math.ceil(remainingMs / (24 * 60 * 60 * 1000)));
}

/**
 * 数据仓储层：统一收口所有持久化操作，后续接入云同步/Adapter 时只改此处
 */
export const memoRepository = {
  listActive(): MemoItem[] {
    return sortActive(readAllRaw().filter((item) => !item.deletedAt));
  },

  listTrash(): MemoItem[] {
    const all = readAllRaw();
    const now = Date.now();
    const valid = all.filter(
      (item) => !item.deletedAt || now - item.deletedAt < TRASH_RETENTION_MS
    );
    if (valid.length !== all.length) {
      writeAllRaw(valid);
    }
    return valid
      .filter((item) => Boolean(item.deletedAt))
      .sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0));
  },

  create(content: string): MemoItem {
    const trimmed = content.trim();
    const now = Date.now();
    const newItem: MemoItem = {
      id: generateId(),
      content: trimmed,
      tags: extractTags(trimmed),
      attachments: [],
      isPinned: false,
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local',
    };
    const all = readAllRaw();
    all.unshift(newItem);
    writeAllRaw(all);
    return newItem;
  },

  updateContent(id: string, content: string): MemoItem | null {
    const trimmed = content.trim();
    const all = readAllRaw();
    const idx = all.findIndex((item) => item.id === id);
    if (idx === -1) return null;

    const updated: MemoItem = {
      ...all[idx],
      content: trimmed,
      tags: extractTags(trimmed),
      updatedAt: Date.now(),
      syncStatus: all[idx].syncStatus === 'synced' ? 'dirty' : all[idx].syncStatus,
    };
    all[idx] = updated;
    writeAllRaw(all);
    return updated;
  },

  togglePin(id: string): MemoItem | null {
    const all = readAllRaw();
    const idx = all.findIndex((item) => item.id === id);
    if (idx === -1) return null;

    const updated: MemoItem = {
      ...all[idx],
      isPinned: !all[idx].isPinned,
      updatedAt: Date.now(),
      syncStatus: all[idx].syncStatus === 'synced' ? 'dirty' : all[idx].syncStatus,
    };
    all[idx] = updated;
    writeAllRaw(all);
    return updated;
  },

  softDelete(id: string): boolean {
    const all = readAllRaw();
    const idx = all.findIndex((item) => item.id === id);
    if (idx === -1) return false;

    all[idx] = {
      ...all[idx],
      isPinned: false,
      deletedAt: Date.now(),
      updatedAt: Date.now(),
      syncStatus: all[idx].syncStatus === 'synced' ? 'dirty' : all[idx].syncStatus,
    };
    writeAllRaw(all);
    return true;
  },

  restore(id: string): boolean {
    const all = readAllRaw();
    const idx = all.findIndex((item) => item.id === id);
    if (idx === -1) return false;

    const restored = { ...all[idx] };
    delete restored.deletedAt;
    restored.updatedAt = Date.now();
    restored.syncStatus = restored.syncStatus === 'synced' ? 'dirty' : restored.syncStatus;
    all[idx] = restored;
    writeAllRaw(all);
    return true;
  },

  hardDelete(id: string): boolean {
    const all = readAllRaw();
    const next = all.filter((item) => item.id !== id);
    if (next.length === all.length) return false;
    writeAllRaw(next);
    return true;
  },

  clearTrash(): number {
    const all = readAllRaw();
    const activeOnly = all.filter((item) => !item.deletedAt);
    const removedCount = all.length - activeOnly.length;
    writeAllRaw(activeOnly);
    return removedCount;
  },

  markSynced(id: string, remoteIds?: Record<string, string>): MemoItem | null {
    const all = readAllRaw();
    const idx = all.findIndex((item) => item.id === id);
    if (idx === -1) return null;

    const current = all[idx];
    const updated: MemoItem = {
      ...current,
      remoteIds: remoteIds ? { ...(current.remoteIds ?? {}), ...remoteIds } : current.remoteIds,
      syncStatus: 'synced',
    };
    all[idx] = updated;
    writeAllRaw(all);
    return updated;
  },

  exportJson(): string {
    return JSON.stringify(
      {
        app: 'HandyMemo',
        version: 1,
        exportedAt: Date.now(),
        items: readAllRaw(),
      },
      null,
      2
    );
  },

  /**
   * 合并导入 JSON 备份（按 id 去重，保留 updatedAt 较新的版本，防止误覆盖）
   */
  importJson(rawJson: string): { added: number; updated: number } {
    const parsed = JSON.parse(rawJson) as { items?: MemoItem[] } | MemoItem[];
    const incoming = Array.isArray(parsed) ? parsed : parsed?.items;
    if (!Array.isArray(incoming)) {
      throw new Error('无效的备份 JSON 格式');
    }

    const existing = readAllRaw();
    const map = new Map<string, MemoItem>(existing.map((item) => [item.id, item]));
    let added = 0;
    let updated = 0;

    for (const item of incoming) {
      if (!item?.id || typeof item.content !== 'string') continue;
      const normalized: MemoItem = {
        ...item,
        tags: Array.isArray(item.tags) ? item.tags : extractTags(item.content),
        attachments: Array.isArray(item.attachments) ? item.attachments : [],
        isPinned: Boolean(item.isPinned),
        createdAt: item.createdAt ?? Date.now(),
        updatedAt: item.updatedAt ?? Date.now(),
        syncStatus: item.syncStatus ?? 'local',
      };

      const prev = map.get(normalized.id);
      if (!prev) {
        map.set(normalized.id, normalized);
        added++;
      } else if (normalized.updatedAt > prev.updatedAt) {
        map.set(normalized.id, normalized);
        updated++;
      }
    }

    writeAllRaw(Array.from(map.values()));
    return { added, updated };
  },

  getDraft(): string {
    try {
      const draft = uni.getStorageSync(DRAFT_STORAGE_KEY);
      return typeof draft === 'string' ? draft : '';
    } catch {
      return '';
    }
  },

  saveDraft(text: string): void {
    try {
      uni.setStorageSync(DRAFT_STORAGE_KEY, text);
    } catch {
      // ignore draft persistence errors
    }
  },

  getActiveMemoId(): string | null {
    try {
      const id = uni.getStorageSync(ACTIVE_MEMO_ID_KEY);
      return typeof id === 'string' && id.length > 0 ? id : null;
    } catch {
      return null;
    }
  },

  saveActiveMemoId(id: string | null): void {
    try {
      if (id) {
        uni.setStorageSync(ACTIVE_MEMO_ID_KEY, id);
      } else {
        uni.removeStorageSync(ACTIVE_MEMO_ID_KEY);
      }
    } catch {
      // ignore persistence errors
    }
  },
};
