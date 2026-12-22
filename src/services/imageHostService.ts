import { getImageHostConfig, getSyncConfig } from '@/services/configService';

export interface ImageUploadResult {
  url: string;
  warning?: string;
}

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function readByDotPath(obj: unknown, dotPath: string): string | null {
  if (!obj || typeof obj !== 'object' || !dotPath.trim()) return null;
  const parts = dotPath.trim().split('.');
  let current: unknown = obj;
  for (const key of parts) {
    if (!current || typeof current !== 'object') return null;
    current = (current as Record<string, unknown>)[key];
  }
  return typeof current === 'string' && current.trim() ? current.trim() : null;
}

function parseHeadersJson(raw: string): Record<string, string> {
  if (!raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string') result[k] = v;
    }
    return result;
  } catch {
    return {};
  }
}

/**
 * 将微信临时路径（http://tmp/...）转存到应用持久目录，避免清理缓存后丢失
 */
export function persistLocalImage(tempFilePath: string): Promise<string> {
  if (!tempFilePath || /^https?:\/\//i.test(tempFilePath) && !tempFilePath.startsWith('http://tmp/')) {
    return Promise.resolve(tempFilePath);
  }
  return new Promise((resolve) => {
    try {
      const fs = uni.getFileSystemManager?.();
      if (!fs || typeof fs.saveFile !== 'function') {
        resolve(tempFilePath);
        return;
      }
      fs.saveFile({
        tempFilePath,
        success: (res) => {
          resolve(res?.savedFilePath ?? tempFilePath);
        },
        fail: () => {
          resolve(tempFilePath);
        },
      });
    } catch {
      resolve(tempFilePath);
    }
  });
}

function uploadViaUni(
  url: string,
  filePath: string,
  name: string,
  header: Record<string, string>
): Promise<{ statusCode: number; data: unknown }> {
  return new Promise((resolve, reject) => {
    uni.uploadFile({
      url,
      filePath,
      name,
      header,
      timeout: 15000,
      success: (res) => {
        let parsed: unknown = res.data;
        if (typeof res.data === 'string') {
          try {
            parsed = JSON.parse(res.data);
          } catch {
            parsed = res.data;
          }
        }
        resolve({ statusCode: res.statusCode, data: parsed });
      },
      fail: (err) => {
        reject(new Error(err?.errMsg ?? '上传请求失败'));
      },
    });
  });
}

/**
 * 根据用户图床配置上传图片；若配置未完善或上传失败，自动降级为本地持久存储
 */
export async function uploadImageWithConfiguredHost(
  tempFilePath: string
): Promise<ImageUploadResult> {
  const config = getImageHostConfig();

  if (config.provider === 'local') {
    const saved = await persistLocalImage(tempFilePath);
    return { url: saved };
  }

  try {
    if (config.provider === 'memos') {
      const syncCfg = getSyncConfig();
      const baseUrl = normalizeBaseUrl(syncCfg.memos.baseUrl);
      const token = syncCfg.memos.accessToken.trim();
      if (!baseUrl || !token) {
        const localUrl = await persistLocalImage(tempFilePath);
        return { url: localUrl, warning: '未配置 Memos 地址或 Token，已暂存本地' };
      }
      const res = await uploadViaUni(`${baseUrl}/api/v1/resource/blob`, tempFilePath, 'file', {
        Authorization: `Bearer ${token}`,
      });
      if (res.statusCode >= 200 && res.statusCode < 300 && res.data && typeof res.data === 'object') {
        const body = res.data as { name?: string; id?: number | string; externalLink?: string };
        const remoteUrl = body.externalLink
          ? body.externalLink
          : body.name
            ? `${baseUrl}/file/${body.name}`
            : body.id !== undefined
              ? `${baseUrl}/o/r/${body.id}`
              : '';
        if (remoteUrl) return { url: remoteUrl };
      }
      throw new Error(`Memos 上传失败 (${res.statusCode})`);
    }

    if (config.provider === 'smms') {
      const token = config.smms.token.trim();
      if (!token) {
        const localUrl = await persistLocalImage(tempFilePath);
        return { url: localUrl, warning: '未填写 SM.MS Token，已暂存本地' };
      }
      const res = await uploadViaUni('https://smms.app/api/v2/upload', tempFilePath, 'smfile', {
        Authorization: token,
      });
      if (res.statusCode >= 200 && res.statusCode < 300 && res.data && typeof res.data === 'object') {
        const body = res.data as { success?: boolean; data?: { url?: string }; images?: string; message?: string };
        const remoteUrl = body.data?.url ?? body.images ?? '';
        if (remoteUrl) return { url: remoteUrl };
        throw new Error(body.message ?? 'SM.MS 未返回图片地址');
      }
      throw new Error(`SM.MS 上传失败 (${res.statusCode})`);
    }

    if (config.provider === 'custom') {
      const uploadUrl = config.custom.uploadUrl.trim();
      if (!uploadUrl) {
        const localUrl = await persistLocalImage(tempFilePath);
        return { url: localUrl, warning: '未填写自定义图床地址，已暂存本地' };
      }
      const res = await uploadViaUni(
        uploadUrl,
        tempFilePath,
        config.custom.fieldName.trim() || 'file',
        parseHeadersJson(config.custom.headersJson)
      );
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const remoteUrl = readByDotPath(res.data, config.custom.responsePath || 'data.url');
        if (remoteUrl) return { url: remoteUrl };
        throw new Error('响应中未解析到图片地址，请检查返回路径配置');
      }
      throw new Error(`自定义图床上传失败 (${res.statusCode})`);
    }
  } catch (err) {
    const localUrl = await persistLocalImage(tempFilePath);
    const msg = err instanceof Error ? err.message : '图床上传失败';
    return { url: localUrl, warning: `${msg}，已暂存本地` };
  }

  const fallback = await persistLocalImage(tempFilePath);
  return { url: fallback };
}
