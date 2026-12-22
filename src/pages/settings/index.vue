<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { useMemoStore } from '@/composables/useMemoStore';
import {
  formatRegionDisplayName,
  getSelectedWeatherRegion,
  saveSelectedWeatherRegion,
  type WeatherRegion,
} from '@/services/weatherService';
import {
  getImageHostConfig,
  getImageHostProviderLabel,
  getSyncConfig,
  getSyncProviderLabel,
} from '@/services/configService';
import {
  getArchiveIcon,
  getCloudSyncIcon,
  getDocumentIcon,
  getFeedbackIcon,
  getGithubIcon,
  getImageHostIcon,
  getImportIcon,
  getLocationPinIcon,
  getWeatherIcon,
} from '@/utils/iconUtil';
import {
  getInitialTheme,
  saveThemeMode,
  setNavigationBarTheme,
  type ThemeMode,
} from '@/utils/themeUtil';

const isDark = ref<ThemeMode>(getInitialTheme());
const selectedRegion = ref<WeatherRegion>(getSelectedWeatherRegion());
const syncLabel = ref<string>(getSyncProviderLabel(getSyncConfig().provider));
const imageHostLabel = ref<string>(getImageHostProviderLabel(getImageHostConfig().provider));
const regionDisplayName = computed(() => formatRegionDisplayName(selectedRegion.value.names));
const iconColor = computed(() => (isDark.value === 'dark' ? '#94A3B8' : '#475569'));
const icons = computed(() => ({
  theme: getWeatherIcon('sun', iconColor.value),
  location: getLocationPinIcon(iconColor.value),
  sync: getCloudSyncIcon(iconColor.value),
  imageHost: getImageHostIcon(iconColor.value),
  markdown: getDocumentIcon(iconColor.value),
  archive: getArchiveIcon(iconColor.value),
  import: getImportIcon(iconColor.value),
  feedback: getFeedbackIcon(iconColor.value),
  github: getGithubIcon(iconColor.value),
}));
const cardStyle = computed(() =>
  isDark.value === 'dark'
    ? 'background-color: var(--hm-bg-elevated); border: 1px solid var(--hm-border-subtle); box-shadow: var(--hm-shadow-float);'
    : 'background-color: var(--hm-bg-elevated); border: 1px solid var(--hm-border-subtle); box-shadow: 0 6px 18px rgba(15, 23, 42, 0.07);'
);

const {
  exportMarkdown,
  exportBackupJson,
  importBackupJson,
} = useMemoStore();

watch(
  isDark,
  (val) => {
    setNavigationBarTheme(val);
  },
  { immediate: true }
);

onShow(() => {
  isDark.value = getInitialTheme();
  selectedRegion.value = getSelectedWeatherRegion();
  syncLabel.value = getSyncProviderLabel(getSyncConfig().provider);
  imageHostLabel.value = getImageHostProviderLabel(getImageHostConfig().provider);
});

const goToSyncConfig = () => {
  uni.navigateTo({ url: '/pages/sync-config/index' });
};

const goToImageHost = () => {
  uni.navigateTo({ url: '/pages/image-host/index' });
};

const handleSetTheme = (theme: ThemeMode) => {
  isDark.value = theme;
  saveThemeMode(theme);
};

const handleRegionChange = (e: {
  detail?: { value?: string[]; code?: string[] };
}) => {
  const value = e?.detail?.value;
  const code = e?.detail?.code;
  if (!Array.isArray(value) || value.length < 3 || !Array.isArray(code) || code.length < 3) {
    return;
  }
  const names: [string, string, string] = [
    String(value[0] ?? ''),
    String(value[1] ?? ''),
    String(value[2] ?? ''),
  ];
  const codes: [string, string, string] = [
    String(code[0] ?? ''),
    String(code[1] ?? ''),
    String(code[2] ?? ''),
  ];
  selectedRegion.value = saveSelectedWeatherRegion(names, codes);
  uni.showToast({
    title: `天气地区已设为 ${formatRegionDisplayName(names)}`,
    icon: 'none',
  });
};

const copyToClipboard = (data: string, successTitle: string) => {
  uni.setClipboardData({
    data,
    success: () => {
      uni.showToast({ title: successTitle, icon: 'success' });
    },
  });
};

const handleExportMarkdown = () => {
  copyToClipboard(exportMarkdown(), '已复制 Markdown');
};

const handleExportJson = () => {
  copyToClipboard(exportBackupJson(), '已复制 JSON 备份');
};

const handleImportJson = () => {
  uni.getClipboardData({
    success: (res) => {
      const raw = res.data?.trim();
      if (!raw) {
        uni.showToast({ title: '剪贴板为空', icon: 'none' });
        return;
      }
      try {
        const { added, updated } = importBackupJson(raw);
        uni.showToast({
          title: `恢复成功：新增 ${added} 条，更新 ${updated} 条`,
          icon: 'none',
          duration: 2200,
        });
      } catch {
        uni.showToast({ title: '剪贴板不是有效的 JSON 备份', icon: 'none' });
      }
    },
    fail: () => {
      uni.showToast({ title: '读取剪贴板失败', icon: 'none' });
    },
  });
};

const GITHUB_REPO_URL = 'https://github.com/lanzm/HandyMemo';
const handleCopyGithub = () => {
  copyToClipboard(GITHUB_REPO_URL, '已复制开源地址');
};

</script>

<template>
  <view
    class="page-container min-h-screen flex flex-col justify-between px-4 pt-3 pb-8 box-border"
    :class="isDark"
    style="background-color: var(--hm-bg-page); color: var(--hm-text-primary);"
  >
    <view class="flex flex-col">
      <!-- 外观主题 -->
      <view class="mb-5">
        <text class="text-[13px] font-semibold mb-2.5 block px-1" style="color: var(--hm-text-muted);">
          外观主题
        </text>
        <view
          class="px-4 py-4 rounded-[12px] flex items-center justify-between"
          :style="cardStyle"
        >
          <view class="flex items-center gap-3 flex-1 mr-3">
            <image :src="icons.theme" class="w-[19px] h-[19px] shrink-0" mode="aspectFit" />
            <view>
              <text class="text-[15px] font-medium block">界面风格</text>
              <text class="text-[13px] mt-0.5 block" style="color: var(--hm-text-muted);">
                切换浅色或深色界面
              </text>
            </view>
          </view>
          <view
            class="p-1 rounded-[10px] flex items-center shrink-0"
            :style="{
              backgroundColor: isDark === 'dark' ? '#0F172A' : '#F4F4F5',
              border: '1px solid var(--hm-border-subtle)',
            }"
          >
            <view
              class="px-3.5 py-1.5 rounded-[8px] flex items-center justify-center text-[13px] font-medium transition-all"
              :style="
                isDark === 'light'
                  ? 'background-color: #FFFFFF; color: var(--hm-color-brand); box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);'
                  : 'color: var(--hm-text-muted);'
              "
              @tap="handleSetTheme('light')"
            >
              <text class="leading-none">浅色</text>
            </view>
            <view
              class="px-3.5 py-1.5 rounded-[8px] flex items-center justify-center text-[13px] font-medium transition-all"
              :style="
                isDark === 'dark'
                  ? 'background-color: #1E293B; color: #60A5FA; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);'
                  : 'color: var(--hm-text-muted);'
              "
              @tap="handleSetTheme('dark')"
            >
              <text class="leading-none">深色</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 天气位置 -->
      <view class="mb-5">
        <text class="text-[13px] font-semibold mb-2.5 block px-1" style="color: var(--hm-text-muted);">
          天气位置
        </text>
        <picker
          mode="region"
          :value="selectedRegion.names"
          @change="handleRegionChange"
        >
          <view
            class="px-4 py-4 rounded-[12px] flex items-center justify-between active:opacity-80"
            :style="cardStyle"
          >
            <view class="flex items-center gap-3 flex-1 mr-3">
              <image :src="icons.location" class="w-[19px] h-[19px] shrink-0" mode="aspectFit" />
              <view>
                <text class="text-[15px] font-medium block">所在省市区</text>
                <text class="text-[13px] mt-0.5 block" style="color: var(--hm-text-muted);">
                  用于首页天气展示
                </text>
              </view>
            </view>
            <view
              class="h-8 px-3.5 rounded-[8px] flex items-center justify-center shrink-0"
              style="background-color: var(--hm-color-brand-subtle);"
            >
              <text class="text-[13px] font-medium leading-none" style="color: var(--hm-color-brand);">
                {{ regionDisplayName }}
              </text>
            </view>
          </view>
        </picker>
      </view>

      <!-- 云端与存储 -->
      <view class="mb-5">
        <text class="text-[13px] font-semibold mb-2.5 block px-1" style="color: var(--hm-text-muted);">
          云端与存储
        </text>
        <view class="rounded-[12px] overflow-hidden" :style="cardStyle">
          <view
            class="px-4 py-4 flex items-center justify-between active:opacity-70"
            @tap="goToSyncConfig"
          >
            <view class="flex items-center gap-3 flex-1 mr-3">
              <image :src="icons.sync" class="w-[19px] h-[19px] shrink-0" mode="aspectFit" />
              <view>
                <text class="text-[15px] font-medium block">数据同步</text>
                <text class="text-[13px] mt-0.5 block" style="color: var(--hm-text-muted);">
                  支持 Memos 与 WebDAV 云端同步
                </text>
              </view>
            </view>
            <view
              class="h-8 px-3.5 rounded-[8px] flex items-center justify-center shrink-0"
              style="background-color: var(--hm-color-brand-subtle);"
            >
              <text class="text-[13px] font-medium leading-none" style="color: var(--hm-color-brand);">
                {{ syncLabel }}
              </text>
            </view>
          </view>

          <view class="mx-4 h-[1px]" style="background-color: var(--hm-border-subtle);" />

          <view
            class="px-4 py-4 flex items-center justify-between active:opacity-70"
            @tap="goToImageHost"
          >
            <view class="flex items-center gap-3 flex-1 mr-3">
              <image :src="icons.imageHost" class="w-[19px] h-[19px] shrink-0" mode="aspectFit" />
              <view>
                <text class="text-[15px] font-medium block">图床服务</text>
                <text class="text-[13px] mt-0.5 block" style="color: var(--hm-text-muted);">
                  支持本地持久、Memos、SM.MS 与自定义
                </text>
              </view>
            </view>
            <view
              class="h-8 px-3.5 rounded-[8px] flex items-center justify-center shrink-0"
              style="background-color: var(--hm-color-brand-subtle);"
            >
              <text class="text-[13px] font-medium leading-none" style="color: var(--hm-color-brand);">
                {{ imageHostLabel }}
              </text>
            </view>
          </view>
        </view>
      </view>

      <!-- 数据导出与防丢失备份 -->
      <view class="mb-5">
        <text class="text-[13px] font-semibold mb-2.5 block px-1" style="color: var(--hm-text-muted);">
          导出与备份
        </text>
        <view class="rounded-[12px] overflow-hidden" :style="cardStyle">
          <view
            class="px-4 py-4 flex items-center justify-between active:opacity-70"
            @tap="handleExportMarkdown"
          >
            <view class="flex items-center gap-3 flex-1 mr-3">
              <image :src="icons.markdown" class="w-[19px] h-[19px] shrink-0" mode="aspectFit" />
              <view>
                <text class="text-[15px] font-medium block">导出为 Markdown</text>
                <text class="text-[13px] mt-0.5 block" style="color: var(--hm-text-muted);">
                  复制到剪贴板，兼容 Notion / Obsidian
                </text>
              </view>
            </view>
            <view
              class="h-8 px-3.5 rounded-[8px] flex items-center justify-center shrink-0"
              style="background-color: var(--hm-color-brand-subtle);"
            >
              <text class="text-[13px] font-medium leading-none" style="color: var(--hm-color-brand);">
                复制
              </text>
            </view>
          </view>

          <view class="mx-4 h-[1px]" style="background-color: var(--hm-border-subtle);" />

          <view
            class="px-4 py-4 flex items-center justify-between active:opacity-70"
            @tap="handleExportJson"
          >
            <view class="flex items-center gap-3 flex-1 mr-3">
              <image :src="icons.archive" class="w-[19px] h-[19px] shrink-0" mode="aspectFit" />
              <view>
                <text class="text-[15px] font-medium block">导出 JSON 完整备份</text>
                <text class="text-[13px] mt-0.5 block" style="color: var(--hm-text-muted);">
                  含时间戳、置顶与软删除元数据
                </text>
              </view>
            </view>
            <view
              class="h-8 px-3.5 rounded-[8px] flex items-center justify-center shrink-0"
              style="background-color: var(--hm-color-brand-subtle);"
            >
              <text class="text-[13px] font-medium leading-none" style="color: var(--hm-color-brand);">
                备份
              </text>
            </view>
          </view>

          <view class="mx-4 h-[1px]" style="background-color: var(--hm-border-subtle);" />

          <view
            class="px-4 py-4 flex items-center justify-between active:opacity-70"
            @tap="handleImportJson"
          >
            <view class="flex items-center gap-3 flex-1 mr-3">
              <image :src="icons.import" class="w-[19px] h-[19px] shrink-0" mode="aspectFit" />
              <view>
                <text class="text-[15px] font-medium block">从剪贴板恢复 JSON 备份</text>
                <text class="text-[13px] mt-0.5 block" style="color: var(--hm-text-muted);">
                  按 ID 智能合并，不会覆盖更新的记录
                </text>
              </view>
            </view>
            <view
              class="h-8 px-3.5 rounded-[8px] flex items-center justify-center shrink-0"
              style="background-color: var(--hm-color-brand-subtle);"
            >
              <text class="text-[13px] font-medium leading-none" style="color: var(--hm-color-brand);">
                导入
              </text>
            </view>
          </view>
        </view>
      </view>

      <!-- 关于与支持 -->
      <view class="mb-5">
        <text class="text-[13px] font-semibold mb-2.5 block px-1" style="color: var(--hm-text-muted);">
          关于与支持
        </text>
        <view class="rounded-[12px] overflow-hidden" :style="cardStyle">
          <button
            class="hm-feedback-btn px-4 py-4 flex items-center justify-between active:opacity-70"
            open-type="feedback"
          >
            <view class="flex items-center gap-3 flex-1 mr-3 text-left">
              <image :src="icons.feedback" class="w-[19px] h-[19px] shrink-0" mode="aspectFit" />
              <view>
                <text class="text-[15px] font-medium block" style="color: var(--hm-text-primary);">
                  意见反馈
                </text>
                <text class="text-[13px] mt-0.5 block" style="color: var(--hm-text-muted);">
                  问题上报与功能建议
                </text>
              </view>
            </view>
            <view
              class="h-8 px-3.5 rounded-[8px] flex items-center justify-center shrink-0"
              style="background-color: var(--hm-color-brand-subtle);"
            >
              <text class="text-[13px] font-medium leading-none" style="color: var(--hm-color-brand);">
                反馈
              </text>
            </view>
          </button>

          <view class="mx-4 h-[1px]" style="background-color: var(--hm-border-subtle);" />

          <view
            class="px-4 py-4 flex items-center justify-between active:opacity-70"
            @tap="handleCopyGithub"
          >
            <view class="flex items-center gap-3 flex-1 mr-3">
              <image :src="icons.github" class="w-[19px] h-[19px] shrink-0" mode="aspectFit" />
              <view>
                <text class="text-[15px] font-medium block">开源地址</text>
                <text class="text-[13px] mt-0.5 block" style="color: var(--hm-text-muted);">
                  github.com/lanzm/HandyMemo
                </text>
              </view>
            </view>
            <view
              class="h-8 px-3.5 rounded-[8px] flex items-center justify-center shrink-0"
              style="background-color: var(--hm-color-brand-subtle);"
            >
              <text class="text-[13px] font-medium leading-none" style="color: var(--hm-color-brand);">
                复制
              </text>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.hm-feedback-btn {
  width: 100%;
  margin: 0;
  border: none;
  border-radius: 0;
  background-color: transparent;
  line-height: inherit;
  text-align: left;
  box-sizing: border-box;
}

.hm-feedback-btn::after {
  border: none;
}
</style>
