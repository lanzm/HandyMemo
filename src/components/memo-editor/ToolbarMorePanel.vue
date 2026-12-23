<script setup lang="ts">
import { ref, computed } from 'vue';

export interface MoreToolItem {
  title: string;
  name: string;
  icon: string;
  value?: string;
}

interface Props {
  insertTools: MoreToolItem[];
  actionTools: MoreToolItem[];
  subPanel: string;
  tags: string[];
  sketchIcon: string;
  redoIcon: string;
}

defineOptions({
  name: 'ToolbarMorePanel',
  // #ifdef MP-WEIXIN
  options: {
    addGlobalClass: true,
    virtualHost: true,
    styleIsolation: 'shared',
  },
  // #endif
});

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: 'select-tool', item: MoreToolItem): void;
  (e: 'back'): void;
  (e: 'confirm', payload: { name: string; link?: string; text?: string; file?: Array<{ path: string }> }): void;
  (e: 'select-tag', tag: string): void;
  (e: 'sub-input-focus'): void;
  (e: 'sub-input-blur'): void;
  (e: 'close'): void;
}>();

const imageForm = ref({ link: '', file: [] as Array<{ path: string }> });
const linkForm = ref({ link: '', text: '' });
const customTag = ref('');

const subPanelTitle = computed(() => {
  const all = [...props.insertTools, ...props.actionTools];
  return all.find((item) => item.name === props.subPanel)?.title ?? '';
});

const resetForms = () => {
  imageForm.value = { link: '', file: [] };
  linkForm.value = { link: '', text: '' };
  customTag.value = '';
};

const selectSubImage = () => {
  uni.chooseImage({
    count: 9,
    sizeType: ['compressed'],
    success: (res) => {
      const paths = Array.isArray(res.tempFilePaths) ? res.tempFilePaths : [];
      if (paths.length === 0) return;
      emit('confirm', {
        name: 'image',
        link: '',
        file: paths.map((path) => ({ path })),
      });
      emit('close');
    },
  });
};

const confirmCustomTag = () => {
  const clean = customTag.value.trim().replace(/^#/, '');
  if (!clean) return;
  emit('select-tag', clean);
};

const confirmSubPanel = () => {
  if (props.subPanel === 'image') {
    emit('confirm', { name: 'image', ...imageForm.value });
  } else if (props.subPanel === 'link') {
    emit('confirm', { name: 'link', ...linkForm.value });
  }
  emit('close');
};

defineExpose({ resetForms });
</script>

<template>
  <view class="hm-panel-card" @tap.stop>
    <template v-if="!subPanel">
      <!-- 第一组：内容插入（图片 / 手绘 / 标签） -->
      <view class="hm-panel-grid hm-panel-3col">
        <view
          v-for="item in insertTools"
          :key="item.title"
          class="hm-style-item"
          @touchend.stop.prevent="emit('select-tool', item)"
          @tap.stop="emit('select-tool', item)"
        >
          <image
            v-if="item.name === 'sketch'"
            :src="sketchIcon"
            class="hm-panel-svg"
            mode="aspectFit"
          />
          <text v-else class="iconfont" :class="item.icon"></text>
          <text class="hm-style-title">{{ item.title }}</text>
        </view>
      </view>

      <view class="hm-panel-divider"></view>

      <!-- 第二组：历史与清理（链接 / 重做 / 清空） -->
      <view class="hm-panel-grid hm-panel-3col">
        <view
          v-for="item in actionTools"
          :key="item.title"
          class="hm-style-item"
          :class="{ 'hm-more-danger': item.name === 'clear' }"
          @touchend.stop.prevent="emit('select-tool', item)"
          @tap.stop="emit('select-tool', item)"
        >
          <image
            v-if="item.name === 'redo'"
            :src="redoIcon"
            class="hm-panel-svg"
            mode="aspectFit"
          />
          <text v-else class="iconfont" :class="item.icon"></text>
          <text class="hm-style-title">{{ item.title }}</text>
        </view>
      </view>
    </template>

    <!-- 原位切换二级面板（图片 / 标签 / 链接，无全屏灰遮罩） -->
    <view v-else class="hm-sub-panel">
      <view class="hm-sub-header">
        <view class="hm-sub-back" @tap.stop="emit('back')">
          <text class="hm-sub-back-arrow">‹</text>
          <text>返回</text>
        </view>
        <text class="hm-sub-title">{{ subPanelTitle }}</text>
        <view
          v-if="subPanel !== 'topic'"
          class="hm-sub-confirm"
          @tap.stop="confirmSubPanel"
        >
          <text>确认</text>
        </view>
        <view v-else class="hm-sub-placeholder"></view>
      </view>

      <!-- 插入图片 -->
      <view v-if="subPanel === 'image'" class="hm-sub-form">
        <view class="hm-sub-row">
          <text class="hm-sub-label">本地</text>
          <view class="hm-sub-upload-btn" @tap.stop="selectSubImage">
            <text>+ 从相册选择图片</text>
          </view>
        </view>
        <view class="hm-sub-row">
          <text class="hm-sub-label">网址</text>
          <input
            v-model="imageForm.link"
            type="text"
            class="hm-sub-input"
            :adjust-position="false"
            placeholder="输入网络图片 URL（可选）"
            @focus="emit('sub-input-focus')"
            @blur="emit('sub-input-blur')"
          />
        </view>
      </view>

      <!-- 添加链接 -->
      <view v-if="subPanel === 'link'" class="hm-sub-form">
        <view class="hm-sub-row">
          <text class="hm-sub-label">地址</text>
          <input
            v-model="linkForm.link"
            type="text"
            class="hm-sub-input"
            :adjust-position="false"
            placeholder="https://..."
            @focus="emit('sub-input-focus')"
            @blur="emit('sub-input-blur')"
          />
        </view>
        <view class="hm-sub-row">
          <text class="hm-sub-label">文本</text>
          <input
            v-model="linkForm.text"
            type="text"
            class="hm-sub-input"
            :adjust-position="false"
            placeholder="显示文本（可选）"
            @focus="emit('sub-input-focus')"
            @blur="emit('sub-input-blur')"
          />
        </view>
      </view>

      <!-- 添加标签 -->
      <view v-if="subPanel === 'topic'" class="hm-sub-form">
        <view class="hm-sub-topic-row">
          <input
            v-model="customTag"
            type="text"
            class="hm-sub-input"
            :adjust-position="false"
            placeholder="输入新标签名（无需 #）"
            @focus="emit('sub-input-focus')"
            @blur="emit('sub-input-blur')"
            @confirm="confirmCustomTag"
          />
          <view class="hm-sub-insert-btn" @tap.stop="confirmCustomTag">插入</view>
        </view>
        <view v-if="tags.length > 0" class="hm-sub-tags">
          <view
            v-for="tag in tags"
            :key="tag"
            class="hm-sub-tag-chip"
            @tap.stop="emit('select-tag', tag)"
          >
            #{{ tag }}
          </view>
        </view>
        <text v-else class="hm-sub-empty">
          暂无历史标签，可在上方输入后插入
        </text>
      </view>
    </view>

    <view class="hm-panel-arrow hm-arrow-more"></view>
  </view>
</template>
