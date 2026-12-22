import type { ImageHostConfig, SyncConfig } from '@/types/storageConfig';

const SYNC_CONFIG_KEY = 'hm_sync_config_v1';
const IMAGE_HOST_CONFIG_KEY = 'hm_image_host_config_v1';

export function createDefaultSyncConfig(): SyncConfig {
  return {
    provider: 'none',
    memos: {
      baseUrl: '',
      accessToken: '',
    },
    webdav: {
      url: 'https://dav.jianguoyun.com/dav/',
      username: '',
      password: '',
      filePath: 'HandyMemo/backup.json',
    },
  };
}

export function createDefaultImageHostConfig(): ImageHostConfig {
  return {
    provider: 'local',
    smms: {
      token: '',
    },
    custom: {
      uploadUrl: '',
      fieldName: 'file',
      headersJson: '',
      responsePath: 'data.url',
    },
  };
}

export function getSyncConfig(): SyncConfig {
  const defaults = createDefaultSyncConfig();
  try {
    const raw = uni.getStorageSync(SYNC_CONFIG_KEY) as Partial<SyncConfig> | '';
    if (!raw || typeof raw !== 'object') return defaults;
    return {
      provider: raw.provider ?? defaults.provider,
      memos: {
        baseUrl: raw.memos?.baseUrl ?? defaults.memos.baseUrl,
        accessToken: raw.memos?.accessToken ?? defaults.memos.accessToken,
      },
      webdav: {
        url: raw.webdav?.url ?? defaults.webdav.url,
        username: raw.webdav?.username ?? defaults.webdav.username,
        password: raw.webdav?.password ?? defaults.webdav.password,
        filePath: raw.webdav?.filePath ?? defaults.webdav.filePath,
      },
      lastSyncedAt: raw.lastSyncedAt,
    };
  } catch {
    return defaults;
  }
}

export function saveSyncConfig(config: SyncConfig): void {
  try {
    uni.setStorageSync(SYNC_CONFIG_KEY, config);
  } catch {
    // 忽略本地存储异常
  }
}

export function getImageHostConfig(): ImageHostConfig {
  const defaults = createDefaultImageHostConfig();
  try {
    const raw = uni.getStorageSync(IMAGE_HOST_CONFIG_KEY) as Partial<ImageHostConfig> | '';
    if (!raw || typeof raw !== 'object') return defaults;
    return {
      provider: raw.provider ?? defaults.provider,
      smms: {
        token: raw.smms?.token ?? defaults.smms.token,
      },
      custom: {
        uploadUrl: raw.custom?.uploadUrl ?? defaults.custom.uploadUrl,
        fieldName: raw.custom?.fieldName ?? defaults.custom.fieldName,
        headersJson: raw.custom?.headersJson ?? defaults.custom.headersJson,
        responsePath: raw.custom?.responsePath ?? defaults.custom.responsePath,
      },
    };
  } catch {
    return defaults;
  }
}

export function saveImageHostConfig(config: ImageHostConfig): void {
  try {
    uni.setStorageSync(IMAGE_HOST_CONFIG_KEY, config);
  } catch {
    // 忽略本地存储异常
  }
}

export function getSyncProviderLabel(provider: SyncConfig['provider']): string {
  if (provider === 'memos') return 'Memos';
  if (provider === 'webdav') return 'WebDAV';
  return '未开启';
}

export function getImageHostProviderLabel(provider: ImageHostConfig['provider']): string {
  if (provider === 'memos') return '跟随 Memos';
  if (provider === 'smms') return 'SM.MS';
  if (provider === 'custom') return '自定义图床';
  return '仅本地';
}
