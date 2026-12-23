import { getSyncConfig, saveSyncConfig } from '@/services/configService';
import { memoRepository } from '@/services/memoRepository';
import type { MemoItem } from '@/types/memo';
import type { SyncConfig } from '@/types/storageConfig';

export interface SyncActionResult {
  ok: boolean;
  message: string;
}

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function encodeBase64Utf8(input: string): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
  const encoded = encodeURIComponent(input);
  const bytes: number[] = [];
  for (let i = 0; i < encoded.length; i += 1) {
    if (encoded[i] === '%') {
      bytes.push(parseInt(encoded.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(encoded.charCodeAt(i));
    }
  }

  let output = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const c1 = bytes[i];
    const c2 = i + 1 < bytes.length ? bytes[i + 1] : NaN;
    const c3 = i + 2 < bytes.length ? bytes[i + 2] : NaN;
    const e1 = c1 >> 2;
    const e2 = ((c1 & 3) << 4) | (Number.isNaN(c2) ? 0 : c2 >> 4);
    const e3 = Number.isNaN(c2) ? 64 : ((c2 & 15) << 2) | (Number.isNaN(c3) ? 0 : c3 >> 6);
    const e4 = Number.isNaN(c3) ? 64 : c3 & 63;
    output += chars.charAt(e1) + chars.charAt(e2) + chars.charAt(e3) + chars.charAt(e4);
  }
  return output;
}

function buildBasicAuth(username: string, password: string): string {
  return `Basic ${encodeBase64Utf8(`${username}:${password}`)}`;
}

function buildWebDavTargetUrl(baseUrl: string, filePath: string): string {
  const cleanBase = normalizeBaseUrl(baseUrl);
  const cleanPath = filePath.trim().replace(/^\/+/, '') || 'HandyMemo/backup.json';
  return `${cleanBase}/${cleanPath}`;
}

async function ensureWebDavParentDirs(
  baseUrl: string,
  filePath: string,
  authHeader: string
): Promise<void> {
  const cleanBase = normalizeBaseUrl(baseUrl);
  const cleanPath = filePath.trim().replace(/^\/+/, '') || 'HandyMemo/backup.json';
  const segments = cleanPath.split('/').filter(Boolean);
  if (segments.length <= 1) return;

  let current = cleanBase;
  for (let i = 0; i < segments.length - 1; i += 1) {
    current = `${current}/${segments[i]}`;
    try {
      await requestAsync({
        url: current,
        method: 'MKCOL' as unknown as UniApp.RequestOptions['method'],
        header: { Authorization: authHeader },
      });
    } catch {
      // 目录已存在或服务端不支持 MKCOL 时忽略，由后续 PUT 状态兜底
    }
  }
}

function requestAsync(options: UniApp.RequestOptions): Promise<{
  statusCode: number;
  data: unknown;
}> {
  return new Promise((resolve, reject) => {
    uni.request({
      ...options,
      timeout: options.timeout ?? 10000,
      success: (res) => {
        resolve({ statusCode: res.statusCode, data: res.data });
      },
      fail: (err) => {
        reject(new Error(err?.errMsg ?? '网络请求失败'));
      },
    });
  });
}

export async function testSyncConnection(config: SyncConfig): Promise<SyncActionResult> {
  if (config.provider === 'none') {
    return { ok: false, message: '请先选择同步服务商' };
  }

  try {
    if (config.provider === 'memos') {
      const baseUrl = normalizeBaseUrl(config.memos.baseUrl);
      const token = config.memos.accessToken.trim();
      if (!baseUrl || !token) {
        return { ok: false, message: '请填写 Memos 服务器地址和 Token' };
      }
      const res = await requestAsync({
        url: `${baseUrl}/api/v1/memos?pageSize=1`,
        method: 'GET',
        header: { Authorization: `Bearer ${token}` },
      });
      if (res.statusCode >= 200 && res.statusCode < 300) {
        return { ok: true, message: 'Memos 连接成功' };
      }
      return { ok: false, message: `连接失败（HTTP ${res.statusCode}）` };
    }

    if (config.provider === 'webdav') {
      const url = config.webdav.url.trim();
      const username = config.webdav.username.trim();
      const password = config.webdav.password;
      if (!url || !username || !password) {
        return { ok: false, message: '请完整填写 WebDAV 地址、账号和应用密码' };
      }
      const targetUrl = buildWebDavTargetUrl(url, config.webdav.filePath);
      const res = await requestAsync({
        url: targetUrl,
        method: 'GET',
        header: { Authorization: buildBasicAuth(username, password) },
      });
      if ((res.statusCode >= 200 && res.statusCode < 300) || res.statusCode === 404) {
        return {
          ok: true,
          message: res.statusCode === 404 ? 'WebDAV 验证通过（首次同步将自动创建备份文件）' : 'WebDAV 连接成功',
        };
      }
      return { ok: false, message: `WebDAV 验证失败（HTTP ${res.statusCode}）` };
    }
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : '连接测试失败',
    };
  }

  return { ok: false, message: '不支持的同步类型' };
}

export async function runSyncNow(): Promise<SyncActionResult> {
  const config = getSyncConfig();
  if (config.provider === 'none') {
    return { ok: false, message: '尚未开启云端同步' };
  }

  if (config.provider === 'webdav') {
    const url = config.webdav.url.trim();
    const username = config.webdav.username.trim();
    const password = config.webdav.password;
    if (!url || !username || !password) {
      return { ok: false, message: 'WebDAV 配置不完整' };
    }
    const authHeader = buildBasicAuth(username, password);
    const targetUrl = buildWebDavTargetUrl(url, config.webdav.filePath);

    try {
      let pulled = 0;
      const getRes = await requestAsync({
        url: targetUrl,
        method: 'GET',
        header: { Authorization: authHeader },
      });

      if (getRes.statusCode >= 200 && getRes.statusCode < 300) {
        const rawText =
          typeof getRes.data === 'string' ? getRes.data : JSON.stringify(getRes.data);
        if (rawText) {
          const merged = memoRepository.importJson(rawText);
          pulled = merged.added + merged.updated;
        }
      } else if (getRes.statusCode !== 404) {
        return { ok: false, message: `拉取失败（HTTP ${getRes.statusCode}）` };
      }

      const payload = memoRepository.exportJson();
      let putRes = await requestAsync({
        url: targetUrl,
        method: 'PUT',
        data: payload,
        header: {
          Authorization: authHeader,
          'Content-Type': 'application/json; charset=utf-8',
        },
      });
      if (putRes.statusCode === 409) {
        await ensureWebDavParentDirs(url, config.webdav.filePath, authHeader);
        putRes = await requestAsync({
          url: targetUrl,
          method: 'PUT',
          data: payload,
          header: {
            Authorization: authHeader,
            'Content-Type': 'application/json; charset=utf-8',
          },
        });
      }
      if (putRes.statusCode >= 200 && putRes.statusCode < 300) {
        saveSyncConfig({ ...config, lastSyncedAt: Date.now() });
        return {
          ok: true,
          message: pulled > 0 ? `同步完成（合并 ${pulled} 条云端更新）` : '已同步到 WebDAV',
        };
      }
      return { ok: false, message: `上传失败（HTTP ${putRes.statusCode}）` };
    } catch (err) {
      return { ok: false, message: err instanceof Error ? err.message : 'WebDAV 同步异常' };
    }
  }

  if (config.provider === 'memos') {
    const baseUrl = normalizeBaseUrl(config.memos.baseUrl);
    const token = config.memos.accessToken.trim();
    if (!baseUrl || !token) {
      return { ok: false, message: 'Memos 配置不完整' };
    }
    const headers = { Authorization: `Bearer ${token}` };

    try {
      const localActive = memoRepository.listActive();
      const dirtyItems = localActive.filter((item) => !item.remoteIds?.memos);
      let pushed = 0;
      let failed = 0;
      let lastError = '';

      for (const item of dirtyItems) {
        const postRes = await requestAsync({
          url: `${baseUrl}/api/v1/memos`,
          method: 'POST',
          header: { ...headers, 'Content-Type': 'application/json' },
          data: { content: item.content },
        });
        if (postRes.statusCode >= 200 && postRes.statusCode < 300 && postRes.data && typeof postRes.data === 'object') {
          const remoteObj = postRes.data as { name?: string; id?: number | string };
          const remoteId = remoteObj.name ?? (remoteObj.id !== undefined ? String(remoteObj.id) : '');
          if (remoteId) {
            memoRepository.markSynced(item.id, { memos: remoteId });
            pushed++;
          } else {
            failed++;
            lastError = 'Memos 响应缺少记录 ID';
          }
        } else {
          failed++;
          lastError = `Memos 同步失败（HTTP ${postRes.statusCode}）`;
        }
      }

      if (failed > 0 && pushed === 0) {
        return { ok: false, message: lastError || 'Memos 同步失败' };
      }

      saveSyncConfig({ ...config, lastSyncedAt: Date.now() });
      if (failed > 0) {
        return { ok: false, message: `已推送 ${pushed} 条，${failed} 条失败（${lastError}）` };
      }
      return {
        ok: true,
        message: pushed > 0 ? `已推送 ${pushed} 条新记录到 Memos` : 'Memos 已是最新状态',
      };
    } catch (err) {
      return { ok: false, message: err instanceof Error ? err.message : 'Memos 同步异常' };
    }
  }

  return { ok: false, message: '不支持的同步类型' };
}
