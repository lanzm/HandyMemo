<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { getSyncConfig, saveSyncConfig } from '@/services/configService';
import { runSyncNow, testSyncConnection } from '@/services/syncService';
import type { SyncConfig, SyncProviderType } from '@/types/storageConfig';
import { getInitialTheme, setNavigationBarTheme, type ThemeMode } from '@/utils/themeUtil';

const isDark = ref<ThemeMode>(getInitialTheme());
const form = ref<SyncConfig>(getSyncConfig());
const isTesting = ref(false);
const isSyncing = ref(false);

const cardStyle = computed(() =>
  isDark.value === 'dark'
    ? 'background-color: var(--hm-bg-elevated); border: 1px solid var(--hm-border-subtle); box-shadow: var(--hm-shadow-float);'
    : 'background-color: var(--hm-bg-elevated); border: 1px solid var(--hm-border-subtle); box-shadow: 0 6px 18px rgba(15, 23, 42, 0.07);'
);

const inputStyle = computed(() => ({
  backgroundColor: isDark.value === 'dark' ? '#0F172A' : '#F8FAFC',
  border: '1px solid var(--hm-border-subtle)',
  color: 'var(--hm-text-primary)',
}));

const providers: Array<{ value: SyncProviderType; label: string }> = [
  { value: 'none', label: '未开启' },
  { value: 'memos', label: 'Memos' },
  { value: 'webdav', label: 'WebDAV' },
];

const lastSyncedText = computed(() => {
  if (!form.value.lastSyncedAt) return '尚未同步';
  const d = new Date(form.value.lastSyncedAt);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}-${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
});

watch(
  isDark,
  (val) => {
    setNavigationBarTheme(val);
  },
  { immediate: true }
);

onShow(() => {
  isDark.value = getInitialTheme();
  form.value = getSyncConfig();
});

const handleSelectProvider = (provider: SyncProviderType) => {
  form.value.provider = provider;
};

const validateForm = (): string | null => {
  if (form.value.provider === 'none') return null;

  if (form.value.provider === 'memos') {
    const baseUrl = form.value.memos.baseUrl.trim();
    const token = form.value.memos.accessToken.trim();
    if (!baseUrl) return '请填写 Memos 服务器地址';
    if (!/^https?:\/\//i.test(baseUrl)) return '服务器地址需以 http:// 或 https:// 开头';
    if (!token) return '请填写 Access Token';
    return null;
  }

  if (form.value.provider === 'webdav') {
    const url = form.value.webdav.url.trim();
    const username = form.value.webdav.username.trim();
    const password = form.value.webdav.password;
    const filePath = form.value.webdav.filePath.trim();
    if (!url) return '请填写 WebDAV 地址';
    if (!/^https?:\/\//i.test(url)) return 'WebDAV 地址需以 http:// 或 https:// 开头';
    if (!username) return '请填写 WebDAV 账号';
    if (!password) return '请填写应用密码';
    if (!filePath) return '请填写备份文件路径';
  }
  return null;
};

const handleSave = () => {
  const error = validateForm();
  if (error) {
    uni.showToast({ title: error, icon: 'none' });
    return;
  }
  saveSyncConfig(form.value);
  uni.showToast({ title: '同步配置已保存', icon: 'success' });
};

const handleTest = async () => {
  if (isTesting.value) return;
  const error = validateForm();
  if (error) {
    uni.showToast({ title: error, icon: 'none' });
    return;
  }
  isTesting.value = true;
  const res = await testSyncConnection(form.value);
  isTesting.value = false;
  uni.showToast({ title: res.message, icon: 'none', duration: 2200 });
};

const handleSyncNow = async () => {
  if (isSyncing.value) return;
  const error = validateForm();
  if (error) {
    uni.showToast({ title: error, icon: 'none' });
    return;
  }
  saveSyncConfig(form.value);
  isSyncing.value = true;
  const res = await runSyncNow();
  isSyncing.value = false;
  form.value = getSyncConfig();
  uni.showToast({ title: res.message, icon: 'none', duration: 2400 });
};
</script>

<template>
  <view
    class="page-container min-h-screen flex flex-col px-4 pt-3 pb-10 box-border"
    :class="isDark"
    style="background-color: var(--hm-bg-page); color: var(--hm-text-primary);"
  >
    <!-- 服务商选择 -->
    <view class="mb-5">
      <text class="text-[13px] font-semibold mb-2.5 block px-1" style="color: var(--hm-text-muted);">
        同步方式
      </text>
      <view class="p-3 rounded-[12px]" :style="cardStyle">
        <view
          class="p-1 rounded-[10px] grid grid-cols-3 gap-1"
          :style="{
            backgroundColor: isDark === 'dark' ? '#0F172A' : '#F4F4F5',
            border: '1px solid var(--hm-border-subtle)',
          }"
        >
          <view
            v-for="item in providers"
            :key="item.value"
            class="py-2 rounded-[8px] flex items-center justify-center text-[13px] font-medium transition-all"
            :style="
              form.provider === item.value
                ? isDark === 'dark'
                  ? 'background-color: #1E293B; color: #60A5FA; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);'
                  : 'background-color: #FFFFFF; color: var(--hm-color-brand); box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);'
                : 'color: var(--hm-text-muted);'
            "
            @tap="handleSelectProvider(item.value)"
          >
            <text class="leading-none">{{ item.label }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- Memos 配置表单 -->
    <view v-if="form.provider === 'memos'" class="mb-5">
      <text class="text-[13px] font-semibold mb-2.5 block px-1" style="color: var(--hm-text-muted);">
        Memos 服务配置
      </text>
      <view class="p-4 rounded-[12px] flex flex-col gap-3.5" :style="cardStyle">
        <view>
          <text class="text-[13px] font-medium mb-1.5 block" style="color: var(--hm-text-secondary);">
            服务器地址
          </text>
          <input
            v-model="form.memos.baseUrl"
            type="text"
            class="h-10 px-3 rounded-[8px] text-sm box-border"
            :style="inputStyle"
            placeholder="https://memos.example.com"
          />
        </view>
        <view>
          <text class="text-[13px] font-medium mb-1.5 block" style="color: var(--hm-text-secondary);">
            Access Token
          </text>
          <input
            v-model="form.memos.accessToken"
            type="text"
            password
            class="h-10 px-3 rounded-[8px] text-sm box-border"
            :style="inputStyle"
            placeholder="输入 Memos API Token"
          />
        </view>
      </view>
    </view>

    <!-- WebDAV 配置表单 -->
    <view v-if="form.provider === 'webdav'" class="mb-5">
      <text class="text-[13px] font-semibold mb-2.5 block px-1" style="color: var(--hm-text-muted);">
        WebDAV 配置（如坚果云 / Alist）
      </text>
      <view class="p-4 rounded-[12px] flex flex-col gap-3.5" :style="cardStyle">
        <view>
          <text class="text-[13px] font-medium mb-1.5 block" style="color: var(--hm-text-secondary);">
            WebDAV 地址
          </text>
          <input
            v-model="form.webdav.url"
            type="text"
            class="h-10 px-3 rounded-[8px] text-sm box-border"
            :style="inputStyle"
            placeholder="https://dav.jianguoyun.com/dav/"
          />
        </view>
        <view>
          <text class="text-[13px] font-medium mb-1.5 block" style="color: var(--hm-text-secondary);">
            账号 / 用户名
          </text>
          <input
            v-model="form.webdav.username"
            type="text"
            class="h-10 px-3 rounded-[8px] text-sm box-border"
            :style="inputStyle"
            placeholder="输入 WebDAV 登录账号"
          />
        </view>
        <view>
          <text class="text-[13px] font-medium mb-1.5 block" style="color: var(--hm-text-secondary);">
            应用密码
          </text>
          <input
            v-model="form.webdav.password"
            type="text"
            password
            class="h-10 px-3 rounded-[8px] text-sm box-border"
            :style="inputStyle"
            placeholder="输入应用专用密码"
          />
        </view>
        <view>
          <text class="text-[13px] font-medium mb-1.5 block" style="color: var(--hm-text-secondary);">
            备份文件路径
          </text>
          <input
            v-model="form.webdav.filePath"
            type="text"
            class="h-10 px-3 rounded-[8px] text-sm box-border"
            :style="inputStyle"
            placeholder="HandyMemo/backup.json"
          />
        </view>
      </view>
    </view>

    <!-- 未开启说明 -->
    <view v-if="form.provider === 'none'" class="mb-5">
      <view class="p-4 rounded-[12px]" :style="cardStyle">
        <text class="text-[14px] font-medium block mb-1">当前为纯本地存储模式</text>
        <text class="text-[13px] leading-relaxed block" style="color: var(--hm-text-muted);">
          数据仅保存在本机。可按需切换至 Memos 或 WebDAV 实现多端云端同步。
        </text>
      </view>
    </view>

    <!-- 操作按钮区 -->
    <view class="flex flex-col gap-3">
      <view class="grid grid-cols-2 gap-3">
        <view
          v-if="form.provider !== 'none'"
          class="h-10 rounded-[10px] flex items-center justify-center active:opacity-75"
          style="background-color: var(--hm-color-brand-subtle);"
          @tap="handleTest"
        >
          <text class="text-sm font-medium leading-none" style="color: var(--hm-color-brand);">
            {{ isTesting ? '测试中...' : '测试连接' }}
          </text>
        </view>
        <view
          class="h-10 rounded-[10px] flex items-center justify-center active:opacity-80"
          :class="form.provider === 'none' ? 'col-span-2' : ''"
          style="background-color: var(--hm-color-brand);"
          @tap="handleSave"
        >
          <text class="text-sm font-medium leading-none text-white">保存配置</text>
        </view>
      </view>

      <view
        v-if="form.provider !== 'none'"
        class="h-10 rounded-[10px] flex items-center justify-center active:opacity-75"
        :style="cardStyle"
        @tap="handleSyncNow"
      >
        <text class="text-sm font-medium leading-none" style="color: var(--hm-text-primary);">
          {{ isSyncing ? '正在同步...' : `立即同步（上次：${lastSyncedText}）` }}
        </text>
      </view>
    </view>

    <text
      v-if="form.provider !== 'none'"
      class="text-[12px] mt-4 px-1 leading-relaxed block"
      style="color: var(--hm-text-sub);"
    >
      提示：微信小程序正式环境需在微信后台配置对应服务器域名白名单；自建服务调试可在开发者工具中开启“不校验合法域名”。
    </text>
  </view>
</template>
