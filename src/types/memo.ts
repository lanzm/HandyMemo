export type SyncStatus = 'local' | 'dirty' | 'synced';

export interface Attachment {
  id: string;
  type: 'image' | 'audio';
  localPath: string;
  duration?: number;
  transcript?: string;
  remoteUrl?: string;
}

export interface MemoItem {
  id: string;
  content: string;
  tags: string[];
  attachments: Attachment[];
  isPinned: boolean;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
  syncStatus: SyncStatus;
  remoteIds?: Record<string, string>;
}

export interface InlineSegment {
  text: string;
  bold: boolean;
  italic?: boolean;
  code?: boolean;
}

export interface ParsedLine {
  index: number;
  raw: string;
  kind: 'todo' | 'quote' | 'list' | 'image' | 'text';
  checked: boolean;
  text: string;
  imageUrl?: string;
  segments: InlineSegment[];
}

export type MemoFilterMode = 'all' | 'pinned' | 'trash';
