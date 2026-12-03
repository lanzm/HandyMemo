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
  getArchiveIcon,
  getDocumentIcon,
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
const regionDisplayName = computed(() => formatRegionDisplayName(selectedRegion.value.names));
const iconColor = computed(() => (isDark.value === 'dark' ? '#94A3B8' : '#475569'));
const icons = computed(() => ({
  theme: getWeatherIcon('sun', iconColor.value),
  location: getLocationPinIcon(iconColor.value),
  markdown: getDocumentIcon(iconColor.value),
  archive: getArchiveIcon(iconColor.value),
  import: getImportIcon(iconColor.value),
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
});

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
        <text class="text-xs font-semibold mb-2 block px-1" style="color: var(--hm-text-muted);">
          外观主题
        </text>
        <view
          class="px-4 py-3.5 rounded-[12px] flex items-center justify-between"
          :style="cardStyle"
        >
          <view class="flex items-center gap-3 flex-1 mr-3">
            <image :src="icons.theme" class="w-[18px] h-[18px] shrink-0" mode="aspectFit" />
            <view>
              <text class="text-sm font-medium block">界面风格</text>
              <text class="text-xs mt-0.5 block" style="color: var(--hm-text-muted);">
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
              class="px-2.5 py-1 rounded-[8px] flex items-center gap-1 text-xs font-medium transition-all"
              :style="
                isDark === 'light'
                  ? 'background-color: #FFFFFF; color: var(--hm-color-brand); box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);'
                  : 'color: var(--hm-text-muted);'
              "
              @tap="handleSetTheme('light')"
            >
              <text class="text-xs leading-none">☀</text>
              <text>浅色</text>
            </view>
            <view
              class="px-2.5 py-1 rounded-[8px] flex items-center gap-1 text-xs font-medium transition-all"
              :style="
                isDark === 'dark'
                  ? 'background-color: #1E293B; color: #60A5FA; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);'
                  : 'color: var(--hm-text-muted);'
              "
              @tap="handleSetTheme('dark')"
            >
              <text class="text-xs leading-none">☾</text>
              <text>深色</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 天气位置 -->
      <view class="mb-5">
        <text class="text-xs font-semibold mb-2 block px-1" style="color: var(--hm-text-muted);">
          天气位置
        </text>
        <picker
          mode="region"
          :value="selectedRegion.names"
          @change="handleRegionChange"
        >
          <view
            class="px-4 py-3.5 rounded-[12px] flex items-center justify-between active:opacity-80"
            :style="cardStyle"
          >
            <view class="flex items-center gap-3 flex-1 mr-3">
              <image :src="icons.location" class="w-[18px] h-[18px] shrink-0" mode="aspectFit" />
              <view>
                <text class="text-sm font-medium block">所在省市区</text>
                <text class="text-xs mt-0.5 block" style="color: var(--hm-text-muted);">
                  用于首页天气展示
                </text>
              </view>
            </view>
            <view
              class="h-7 px-2.5 rounded-[8px] flex items-center justify-center gap-1 shrink-0"
              style="background-color: var(--hm-color-brand-subtle);"
            >
              <text class="text-xs font-medium leading-none" style="color: var(--hm-color-brand);">
                {{ regionDisplayName }}
              </text>
              <text class="text-xs leading-none" style="color: var(--hm-color-brand);">›</text>
            </view>
          </view>
        </picker>
      </view>

      <!-- 数据导出与防丢失备份 -->
      <view class="mb-5">
        <text class="text-xs font-semibold mb-2 block px-1" style="color: var(--hm-text-muted);">
          导出与备份
        </text>
        <view class="rounded-[12px] overflow-hidden" :style="cardStyle">
          <view
            class="px-4 py-3.5 flex items-center justify-between active:opacity-70"
            @tap="handleExportMarkdown"
          >
            <view class="flex items-center gap-3 flex-1 mr-3">
              <image :src="icons.markdown" class="w-[18px] h-[18px] shrink-0" mode="aspectFit" />
              <view>
                <text class="text-sm font-medium block">导出为 Markdown</text>
                <text class="text-xs mt-0.5 block" style="color: var(--hm-text-muted);">
                  复制到剪贴板，兼容 Notion / Obsidian
                </text>
              </view>
            </view>
            <view
              class="h-7 px-3 rounded-[8px] flex items-center justify-center shrink-0"
              style="background-color: var(--hm-color-brand-subtle);"
            >
              <text class="text-xs font-medium leading-none" style="color: var(--hm-color-brand);">
                复制
              </text>
            </view>
          </view>

          <view class="mx-4 h-[1px]" style="background-color: var(--hm-border-subtle);" />

          <view
            class="px-4 py-3.5 flex items-center justify-between active:opacity-70"
            @tap="handleExportJson"
          >
            <view class="flex items-center gap-3 flex-1 mr-3">
              <image :src="icons.archive" class="w-[18px] h-[18px] shrink-0" mode="aspectFit" />
              <view>
                <text class="text-sm font-medium block">导出 JSON 完整备份</text>
                <text class="text-xs mt-0.5 block" style="color: var(--hm-text-muted);">
                  含时间戳、置顶与软删除元数据
                </text>
              </view>
            </view>
            <view
              class="h-7 px-3 rounded-[8px] flex items-center justify-center shrink-0"
              style="background-color: var(--hm-color-brand-subtle);"
            >
              <text class="text-xs font-medium leading-none" style="color: var(--hm-color-brand);">
                备份
              </text>
            </view>
          </view>

          <view class="mx-4 h-[1px]" style="background-color: var(--hm-border-subtle);" />

          <view
            class="px-4 py-3.5 flex items-center justify-between active:opacity-70"
            @tap="handleImportJson"
          >
            <view class="flex items-center gap-3 flex-1 mr-3">
              <image :src="icons.import" class="w-[18px] h-[18px] shrink-0" mode="aspectFit" />
              <view>
                <text class="text-sm font-medium block">从剪贴板恢复 JSON 备份</text>
                <text class="text-xs mt-0.5 block" style="color: var(--hm-text-muted);">
                  按 ID 智能合并，不会覆盖更新的记录
                </text>
              </view>
            </view>
            <view
              class="h-7 px-3 rounded-[8px] flex items-center justify-center shrink-0"
              style="background-color: var(--hm-color-brand-subtle);"
            >
              <text class="text-xs font-medium leading-none" style="color: var(--hm-color-brand);">
                导入
              </text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 底部版本信息 -->
    <view class="pt-4 text-center">
      <text class="text-xs block" style="color: var(--hm-text-sub);">
        随手记 HandyMemo v1.0.0
      </text>
      <text class="text-[11px] mt-1 block" style="color: var(--hm-text-sub);">
        本地优先存储 · 数据仅保存在本机
      </text>
    </view>
  </view>
</template>
