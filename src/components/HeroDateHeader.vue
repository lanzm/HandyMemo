<script setup lang="ts">
import { computed } from 'vue';
import type { SimpleWeatherInfo } from '@/services/weatherService';
import type { ThemeMode } from '@/utils/themeUtil';
import { getWeatherIcon } from '@/utils/iconUtil';

interface Props {
  yearText?: string;
  dayNumber: string;
  monthText: string;
  weekdayText: string;
  timeText?: string;
  isIdleEmpty: boolean;
  weather?: SimpleWeatherInfo | null;
  isDark?: ThemeMode;
}

const props = withDefaults(defineProps<Props>(), {
  yearText: String(new Date().getFullYear()),
  timeText: '',
  weather: null,
  isDark: 'light',
});

const rightColOffset = computed(() => (props.dayNumber.length <= 1 ? 30 : 48));
const morphTransition = 'transform 0.46s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.28s ease';

const dayMorphStyle = computed(() => {
  if (props.isIdleEmpty) {
    return {
      transform: 'translate3d(calc(50vw - 20px - 50%), calc(24vh + 18px), 0) scale(2.15)',
      transformOrigin: 'center center',
      transition: morphTransition,
    };
  }
  return {
    transform: 'translate3d(0, 0, 0) scale(1)',
    transformOrigin: 'left center',
    transition: morphTransition,
  };
});

const compactMetaStyle = computed(() => ({
  left: `${rightColOffset.value}px`,
  opacity: props.isIdleEmpty ? 0 : 1,
  transform: props.isIdleEmpty ? 'translate3d(8px, 0, 0)' : 'translate3d(0, 0, 0)',
  transition: morphTransition,
}));

const weatherIconUrl = computed(() => {
  if (!props.weather) return '';
  const color =
    props.weather.iconKind === 'sun'
      ? '#F59E0B'
      : props.isDark === 'dark'
        ? '#94A3B8'
        : '#64748B';
  return getWeatherIcon(props.weather.iconKind, color);
});
</script>

<template>
  <view class="pointer-events-none">
    <!-- 独立轨迹变形日期基准层（左上角 18px, 20px 为归位原点） -->
    <view class="absolute top-[18px] left-[20px] z-20 pointer-events-none">
      <!-- 1. 方案 A 居中大号数字（02） -->
      <view
        class="absolute top-0 left-0 whitespace-nowrap"
        :style="dayMorphStyle"
      >
        <text
          class="text-[32px] tracking-tight leading-none block"
          :class="isIdleEmpty ? 'font-bold' : 'font-extrabold'"
          style="color: var(--hm-text-primary); font-variant-numeric: tabular-nums;"
        >
          {{ dayNumber }}
        </text>
      </view>

      <!-- 2. 紧凑态右侧元信息（输入后在左上角 02 右侧淡入） -->
      <view
        class="absolute top-[1px] whitespace-nowrap"
        :style="compactMetaStyle"
      >
        <text
          class="text-[13px] font-bold tracking-tight leading-none block"
          style="color: var(--hm-text-primary);"
        >
          {{ monthText }}
        </text>
        <view class="flex items-center gap-1.5 mt-[5px] leading-none">
          <text
            class="text-[12px] font-medium"
            style="color: var(--hm-text-muted);"
          >
            {{ weekdayText }}
          </text>
          <text
            v-if="timeText"
            class="text-[11px] font-normal"
            style="color: var(--hm-text-muted);"
          >
            {{ timeText }}
          </text>
          <template v-if="weather">
            <image :src="weatherIconUrl" class="w-[13px] h-[13px] shrink-0" mode="aspectFit" />
            <text class="text-[11px] font-normal" style="color: var(--hm-text-muted);">
              {{ weather.label }} {{ weather.temperature }}°C
            </text>
          </template>
        </view>
      </view>
    </view>

    <!-- 方案 A 居中空态顶部年月（无点号） -->
    <view
      class="absolute left-1/2 z-20 pointer-events-none whitespace-nowrap transition-all duration-300"
      :style="{
        top: 'calc(24vh - 6px)',
        transform: isIdleEmpty ? 'translate(-50%, 0)' : 'translate(-50%, -8px)',
        opacity: isIdleEmpty ? 1 : 0,
      }"
    >
      <text
        class="text-[13px] font-medium tracking-widest leading-none"
        style="color: var(--hm-text-muted);"
      >
        {{ yearText }}年{{ monthText }}
      </text>
    </view>

    <!-- 方案 A 居中空态底部无边框天气与星期行 -->
    <view
      class="absolute left-1/2 z-20 pointer-events-none flex items-center justify-center gap-1.5 whitespace-nowrap transition-all duration-300"
      :style="{
        top: 'calc(24vh + 98px)',
        transform: isIdleEmpty ? 'translate(-50%, 0)' : 'translate(-50%, -8px)',
        opacity: isIdleEmpty ? 1 : 0,
      }"
    >
      <text class="text-[13px] font-medium leading-none" style="color: var(--hm-text-secondary);">
        {{ weekdayText }}
      </text>
      <template v-if="weather">
        <text class="text-[13px] font-normal leading-none" style="color: var(--hm-text-muted);">·</text>
        <image :src="weatherIconUrl" class="w-[15px] h-[15px] shrink-0" mode="aspectFit" />
        <text class="text-[13px] font-normal leading-none" style="color: var(--hm-text-secondary);">
          {{ weather.label }} {{ weather.temperature }}°C
        </text>
      </template>
    </view>

    <!-- 居中空态时的柔和引导词 -->
    <view
      class="absolute left-1/2 z-20 pointer-events-none whitespace-nowrap transition-all duration-300"
      :style="{
        top: 'calc(24vh + 142px)',
        transform: isIdleEmpty ? 'translate(-50%, 0)' : 'translate(-50%, 10px)',
        opacity: isIdleEmpty ? 0.58 : 0,
      }"
    >
      <text class="text-base font-normal tracking-wide" style="color: var(--hm-text-sub);">
        记下此刻想法...
      </text>
    </view>
  </view>
</template>
