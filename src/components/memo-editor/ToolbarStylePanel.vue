<script setup lang="ts">
export interface StyleToolItem {
  title: string;
  name: string;
  icon: string;
  value?: string | number | boolean;
}

interface Props {
  inlineTools: StyleToolItem[];
  blockTools: StyleToolItem[];
  isFormatActive: (item: StyleToolItem) => boolean;
}

defineOptions({
  name: 'ToolbarStylePanel',
  // #ifdef MP-WEIXIN
  options: {
    addGlobalClass: true,
    virtualHost: true,
    styleIsolation: 'shared',
  },
  // #endif
});

defineProps<Props>();

const emit = defineEmits<{
  (e: 'select', item: StyleToolItem): void;
}>();
</script>

<template>
  <view class="hm-panel-card" @tap.stop>
    <!-- 第一组：行内样式 -->
    <view class="hm-panel-grid hm-panel-3col">
      <view
        v-for="item in inlineTools"
        :key="item.title"
        class="hm-style-item"
        :class="{ 'hm-item-active': isFormatActive(item) }"
        @touchend.stop.prevent="emit('select', item)"
        @tap.stop="emit('select', item)"
      >
        <text class="iconfont" :class="item.icon"></text>
        <text class="hm-style-title">{{ item.title }}</text>
      </view>
    </view>

    <view class="hm-panel-divider"></view>

    <!-- 第二组：块级格式 -->
    <view class="hm-panel-grid hm-panel-3col">
      <view
        v-for="item in blockTools"
        :key="item.title"
        class="hm-style-item"
        :class="{ 'hm-item-active': isFormatActive(item) }"
        @touchend.stop.prevent="emit('select', item)"
        @tap.stop="emit('select', item)"
      >
        <text class="iconfont" :class="item.icon"></text>
        <text class="hm-style-title">{{ item.title }}</text>
      </view>
    </view>

    <view class="hm-panel-arrow hm-arrow-style"></view>
  </view>
</template>
