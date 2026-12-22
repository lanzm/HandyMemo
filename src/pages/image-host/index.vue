<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { getImageHostConfig, getSyncConfig, saveImageHostConfig } from '@/services/configService';
import type { ImageHostConfig, ImageHostProviderType } from '@/types/storageConfig';
import { getInitialTheme, setNavigationBarTheme, type ThemeMode } from '@/utils/themeUtil';

const isDark = ref<ThemeMode>(getInitialTheme());
const form = ref<ImageHostConfig>(getImageHostConfig());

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

const providers: Array<{ value: ImageHostProviderType; label: string }> = [
  { value: 'local', label: '仅本地' },
  { value: 'memos', label: 'Memos' },
  { value: 'smms', label: 'SM.MS' },
  { value: 'custom', label: '自定义' },
];

watch(
  isDark,
  (val) => {
    setNavigationBarTheme(val);
  },
  { immediate: true }
);

onShow(() => {
  isDark.value = getInitialTheme();
  form.value = getImageHostConfig();
});

const handleSelectProvider = (provider: ImageHostProviderType) => {
  form.value.provider = provider;
};

const validateForm = (): string | null => {
  if (form.value.provider === 'local') return null;

  if (form.value.provider === 'memos') {
    const syncCfg = getSyncConfig();
    if (!syncCfg.memos.baseUrl.trim() || !syncCfg.memos.accessToken.trim()) {
      return '请先在「数据同步」中配置 Memos 地址和 Token';
    }
    return null;
  }

  if (form.value.provider === 'smms') {
    if (!form.value.smms.token.trim()) {
      return '请填写 SM.MS API Token';
    }
    return null;
  }

  if (form.value.provider === 'custom') {
    const uploadUrl = form.value.custom.uploadUrl.trim();
    const fieldName = form.value.custom.fieldName.trim();
    const responsePath = form.value.custom.responsePath.trim();
    const headersRaw = form.value.custom.headersJson.trim();
    if (!uploadUrl) return '请填写上传地址';
    if (!/^https?:\/\//i.test(uploadUrl)) return '上传地址需以 http:// 或 https:// 开头';
    if (!fieldName) return '请填写文件字段名';
    if (!responsePath) return '请填写返回链接字段路径';
    if (headersRaw) {
      try {
        const parsed = JSON.parse(headersRaw) as unknown;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return '请求头须为合法的 JSON 对象';
        }
      } catch {
        return '请求头 JSON 格式有误';
      }
    }
  }
  return null;
};

const handleSave = () => {
  const error = validateForm();
  if (error) {
    uni.showToast({ title: error, icon: 'none' });
    return;
  }
  saveImageHostConfig(form.value);
  uni.showToast({ title: '图床配置已保存', icon: 'success' });
};
</script>

<template>
  <view
    class="page-container min-h-screen flex flex-col px-4 pt-3 pb-10 box-border"
    :class="isDark"
    style="background-color: var(--hm-bg-page); color: var(--hm-text-primary);"
  >
    <!-- 图床服务商选择 -->
    <view class="mb-5">
      <text class="text-[13px] font-semibold mb-2.5 block px-1" style="color: var(--hm-text-muted);">
        图床服务
      </text>
      <view class="p-3 rounded-[12px]" :style="cardStyle">
        <view
          class="p-1 rounded-[10px] grid grid-cols-4 gap-1"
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

    <!-- 仅本地说明 -->
    <view v-if="form.provider === 'local'" class="mb-5">
      <view class="p-4 rounded-[12px]" :style="cardStyle">
        <text class="text-[14px] font-medium block mb-1">本地持久存储</text>
        <text class="text-[13px] leading-relaxed block" style="color: var(--hm-text-muted);">
          选图与手绘将自动转存至小程序持久目录，避免临时缓存被清理后失效，无需配置外网图床。
        </text>
      </view>
    </view>

    <!-- 跟随 Memos 说明 -->
    <view v-if="form.provider === 'memos'" class="mb-5">
      <view class="p-4 rounded-[12px]" :style="cardStyle">
        <text class="text-[14px] font-medium block mb-1">复用 Memos 附件上传</text>
        <text class="text-[13px] leading-relaxed block" style="color: var(--hm-text-muted);">
          将直接使用「数据同步」中填写的 Memos 服务器地址与 Token 上传图片，上传失败时自动降级为本地持久存储。
        </text>
      </view>
    </view>

    <!-- SM.MS 配置 -->
    <view v-if="form.provider === 'smms'" class="mb-5">
      <text class="text-[13px] font-semibold mb-2.5 block px-1" style="color: var(--hm-text-muted);">
        SM.MS 配置
      </text>
      <view class="p-4 rounded-[12px]" :style="cardStyle">
        <text class="text-[13px] font-medium mb-1.5 block" style="color: var(--hm-text-secondary);">
          API Token
        </text>
        <input
          v-model="form.smms.token"
          type="text"
          password
          class="h-10 px-3 rounded-[8px] text-sm box-border"
          :style="inputStyle"
          placeholder="输入 SM.MS Secret Token"
        />
      </view>
    </view>

    <!-- 自定义图床配置 -->
    <view v-if="form.provider === 'custom'" class="mb-5">
      <text class="text-[13px] font-semibold mb-2.5 block px-1" style="color: var(--hm-text-muted);">
        自定义上传接口
      </text>
      <view class="p-4 rounded-[12px] flex flex-col gap-3.5" :style="cardStyle">
        <view>
          <text class="text-[13px] font-medium mb-1.5 block" style="color: var(--hm-text-secondary);">
            上传地址 (POST multipart/form-data)
          </text>
          <input
            v-model="form.custom.uploadUrl"
            type="text"
            class="h-10 px-3 rounded-[8px] text-sm box-border"
            :style="inputStyle"
            placeholder="https://img.example.com/api/upload"
          />
        </view>
        <view>
          <text class="text-[13px] font-medium mb-1.5 block" style="color: var(--hm-text-secondary);">
            文件字段名
          </text>
          <input
            v-model="form.custom.fieldName"
            type="text"
            class="h-10 px-3 rounded-[8px] text-sm box-border"
            :style="inputStyle"
            placeholder="file"
          />
        </view>
        <view>
          <text class="text-[13px] font-medium mb-1.5 block" style="color: var(--hm-text-secondary);">
            返回链接字段路径
          </text>
          <input
            v-model="form.custom.responsePath"
            type="text"
            class="h-10 px-3 rounded-[8px] text-sm box-border"
            :style="inputStyle"
            placeholder="data.url"
          />
        </view>
        <view>
          <text class="text-[13px] font-medium mb-1.5 block" style="color: var(--hm-text-secondary);">
            请求头 JSON（可选）
          </text>
          <input
            v-model="form.custom.headersJson"
            type="text"
            class="h-10 px-3 rounded-[8px] text-sm box-border"
            :style="inputStyle"
            placeholder="例如 {'Authorization':'Bearer xxx'}"
          />
        </view>
      </view>
    </view>

    <!-- 保存按钮 -->
    <view
      class="h-10 rounded-[10px] flex items-center justify-center active:opacity-80"
      style="background-color: var(--hm-color-brand);"
      @tap="handleSave"
    >
      <text class="text-sm font-medium leading-none text-white">保存配置</text>
    </view>

    <text
      v-if="form.provider !== 'local'"
      class="text-[12px] mt-4 px-1 leading-relaxed block"
      style="color: var(--hm-text-sub);"
    >
      提示：微信小程序正式环境需将图床域名加入 uploadFile 合法域名白名单；上传失败时会自动降级存本地。
    </text>
  </view>
</template>
