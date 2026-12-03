import { ref, computed } from 'vue';
import type { MemoItem } from '@/types/memo';
import { memoRepository } from '@/services/memoRepository';
import { countPendingTodos, exportMemosToMarkdown, toggleTodoAtLine } from '@/utils/markdownUtil';

const activeMemos = ref<MemoItem[]>([]);
const trashMemos = ref<MemoItem[]>([]);
const initialized = ref(false);

function refreshLists(): void {
  activeMemos.value = memoRepository.listActive();
  trashMemos.value = memoRepository.listTrash();
}

/**
 * 全局共享的灵感记录状态 Composable
 */
export function useMemoStore() {
  if (!initialized.value) {
    refreshLists();
    initialized.value = true;
  }

  const totalCount = computed(() => activeMemos.value.length);
  const trashCount = computed(() => trashMemos.value.length);

  const pendingTodoCount = computed(() =>
    activeMemos.value.reduce((sum, memo) => sum + countPendingTodos(memo.content), 0)
  );

  const allTags = computed(() => {
    const counts = new Map<string, number>();
    for (const memo of activeMemos.value) {
      for (const tag of memo.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));
  });

  const latestMemo = computed<MemoItem | null>(() => activeMemos.value[0] ?? null);

  const addMemo = (content: string): MemoItem | null => {
    if (!content.trim()) return null;
    const created = memoRepository.create(content);
    refreshLists();
    return created;
  };

  const updateMemo = (id: string, content: string): MemoItem | null => {
    if (!content.trim()) return null;
    const updated = memoRepository.updateContent(id, content);
    refreshLists();
    return updated;
  };

  const toggleTodoLine = (id: string, lineIndex: number): void => {
    const target = activeMemos.value.find((m) => m.id === id);
    if (!target) return;
    const nextContent = toggleTodoAtLine(target.content, lineIndex);
    if (nextContent !== target.content) {
      memoRepository.updateContent(id, nextContent);
      refreshLists();
    }
  };

  const togglePin = (id: string): void => {
    memoRepository.togglePin(id);
    refreshLists();
  };

  const moveToTrash = (id: string): void => {
    memoRepository.softDelete(id);
    refreshLists();
  };

  const restoreFromTrash = (id: string): void => {
    memoRepository.restore(id);
    refreshLists();
  };

  const deletePermanently = (id: string): void => {
    memoRepository.hardDelete(id);
    refreshLists();
  };

  const clearTrash = (): number => {
    const removed = memoRepository.clearTrash();
    refreshLists();
    return removed;
  };

  const exportMarkdown = (): string => {
    return exportMemosToMarkdown(activeMemos.value);
  };

  const exportBackupJson = (): string => {
    return memoRepository.exportJson();
  };

  const importBackupJson = (rawJson: string): { added: number; updated: number } => {
    const res = memoRepository.importJson(rawJson);
    refreshLists();
    return res;
  };

  return {
    activeMemos,
    trashMemos,
    totalCount,
    trashCount,
    pendingTodoCount,
    allTags,
    latestMemo,
    refreshLists,
    addMemo,
    updateMemo,
    toggleTodoLine,
    togglePin,
    moveToTrash,
    restoreFromTrash,
    deletePermanently,
    clearTrash,
    exportMarkdown,
    exportBackupJson,
    importBackupJson,
  };
}
