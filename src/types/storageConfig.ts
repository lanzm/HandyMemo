export type SyncProviderType = 'none' | 'memos' | 'webdav';

export interface MemosSyncConfig {
  baseUrl: string;
  accessToken: string;
}

export interface WebDavSyncConfig {
  url: string;
  username: string;
  password: string;
  filePath: string;
}

export interface SyncConfig {
  provider: SyncProviderType;
  memos: MemosSyncConfig;
  webdav: WebDavSyncConfig;
  lastSyncedAt?: number;
}

export type ImageHostProviderType = 'local' | 'memos' | 'smms' | 'custom';

export interface SmmsImageConfig {
  token: string;
}

export interface CustomImageConfig {
  uploadUrl: string;
  fieldName: string;
  headersJson: string;
  responsePath: string;
}

export interface ImageHostConfig {
  provider: ImageHostProviderType;
  smms: SmmsImageConfig;
  custom: CustomImageConfig;
}
