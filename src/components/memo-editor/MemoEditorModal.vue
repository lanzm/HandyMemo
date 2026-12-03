<template>
  <view v-if="show" @touchmove.stop.prevent>
    <view class="hm-editor-mask" @tap.stop="cancel"></view>
    <view class="hm-editor-modal">
      <view class="hm-modal-header">
        <text class="hm-modal-btn" @tap="cancel">取消</text>
        <text class="hm-modal-title">{{ title }}</text>
        <text class="hm-modal-btn hm-modal-confirm" @tap="confirm">确认</text>
      </view>

      <view class="hm-modal-body">
        <!-- 添加图片 -->
        <view v-if="toolName === 'image'" class="hm-form">
          <view class="hm-form-row">
            <text class="hm-form-label">网络图片</text>
            <input
              v-model="imageForm.link"
              type="text"
              class="hm-form-input"
              placeholder="输入图片 URL 地址"
            />
          </view>
          <view class="hm-form-row">
            <text class="hm-form-label">本地图片</text>
            <view class="hm-form-upload-btn" @tap="selectImage">选择相册图片</view>
          </view>
          <view v-if="imageForm.file.length > 0" class="hm-thumb-list">
            <image
              v-for="(item, index) in imageForm.file"
              :key="item.path"
              :src="item.path"
              class="hm-thumb-img"
              mode="aspectFill"
              @tap="deleteImage(index)"
            />
          </view>
        </view>

        <!-- 添加链接 -->
        <view v-if="toolName === 'link'" class="hm-form">
          <view class="hm-form-row">
            <text class="hm-form-label">链接地址</text>
            <input
              v-model="linkForm.link"
              type="text"
              class="hm-form-input"
              placeholder="https://..."
            />
          </view>
          <view class="hm-form-row">
            <text class="hm-form-label">显示文本</text>
            <input
              v-model="linkForm.text"
              type="text"
              class="hm-form-input"
              placeholder="可选，默认使用链接地址"
            />
          </view>
        </view>

        <!-- 标签选择与输入 -->
        <view v-if="toolName === 'topic'" class="hm-topic-box">
          <view class="hm-topic-input-row">
            <input
              v-model="customTag"
              type="text"
              class="hm-form-input"
              placeholder="输入新标签名（无需输入#）"
              @confirm="confirmCustomTag"
            />
            <view class="hm-topic-insert-btn" @tap="confirmCustomTag">插入</view>
          </view>
          <view v-if="tags.length > 0" class="hm-topic-list">
            <view
              v-for="tag in tags"
              :key="tag"
              class="hm-topic-chip"
              @tap="selectTag(tag)"
            >
              #{{ tag }}
            </view>
          </view>
          <text v-else class="hm-topic-empty">
            暂无历史标签，可在上方输入后插入，或在正文中直接输入 #标签名
          </text>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { moreToolList } from './editorTools.js'

export default {
  name: 'MemoEditorModal',
  // #ifdef MP-WEIXIN
  options: {
    addGlobalClass: true,
    virtualHost: true,
    styleIsolation: 'shared'
  },
  // #endif
  props: {
    show: {
      type: Boolean,
      default: false
    },
    toolName: {
      type: String,
      default: ''
    },
    tags: {
      type: Array,
      default: () => []
    }
  },
  emits: ['update:show', 'confirm', 'cancel', 'selectTag'],
  data() {
    return {
      imageForm: { link: '', file: [] },
      linkForm: { link: '', text: '' },
      customTag: ''
    }
  },
  computed: {
    title() {
      const target = moreToolList.find((item) => item.name === this.toolName)
      return target ? target.title : ''
    }
  },
  methods: {
    selectImage() {
      uni.chooseImage({
        count: 9,
        sizeType: ['compressed'],
        success: (res) => {
          const paths = Array.isArray(res.tempFilePaths) ? res.tempFilePaths : []
          this.imageForm.file = paths.map((path) => ({ path }))
        }
      })
    },
    deleteImage(index) {
      this.imageForm.file.splice(index, 1)
    },
    resetForms() {
      this.imageForm = { link: '', file: [] }
      this.linkForm = { link: '', text: '' }
      this.customTag = ''
    },
    selectTag(tag) {
      this.$emit('selectTag', tag)
      this.$emit('update:show', false)
      this.resetForms()
    },
    confirmCustomTag() {
      const clean = (this.customTag || '').trim().replace(/^#/, '')
      if (!clean) return
      this.$emit('selectTag', clean)
      this.$emit('update:show', false)
      this.resetForms()
    },
    cancel() {
      this.$emit('update:show', false)
      this.$emit('cancel')
      this.resetForms()
    },
    confirm() {
      if (this.toolName === 'image') {
        this.$emit('confirm', { name: 'image', ...this.imageForm })
      } else if (this.toolName === 'link') {
        this.$emit('confirm', { name: 'link', ...this.linkForm })
      } else if (this.toolName === 'topic') {
        this.$emit('confirm', { name: 'topic' })
      }
      this.$emit('update:show', false)
      this.resetForms()
    }
  }
}
</script>

<style lang="scss">
.hm-editor-mask {
  position: fixed;
  inset: 0;
  z-index: 998;
  background-color: rgba(15, 23, 42, 0.35);
  pointer-events: auto;
}

.hm-editor-modal {
  position: fixed;
  left: 24rpx;
  right: 24rpx;
  bottom: calc(env(safe-area-inset-bottom) + 24rpx);
  z-index: 999;
  background-color: var(--hm-bg-card, #ffffff);
  border: 1px solid var(--hm-border, #e2e8f0);
  border-radius: 32rpx;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.12);
  overflow: hidden;
  color: var(--hm-text-primary, #1e293b);
  pointer-events: auto;
}

.hm-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 32rpx;
  border-bottom: 1px solid var(--hm-border, #f1f5f9);
}

.hm-modal-title {
  font-size: 30rpx;
  font-weight: 600;
}

.hm-modal-btn {
  font-size: 28rpx;
  color: var(--hm-text-secondary, #64748b);
  padding: 4rpx 8rpx;
}

.hm-modal-confirm {
  color: var(--hm-color-brand, #2563eb);
  font-weight: 600;
}

.hm-modal-body {
  padding: 24rpx 32rpx 32rpx;
}

.hm-form {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.hm-form-row {
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.hm-form-label {
  width: 130rpx;
  font-size: 26rpx;
  color: var(--hm-text-secondary, #64748b);
  flex-shrink: 0;
}

.hm-form-input {
  flex: 1;
  height: 72rpx;
  padding: 0 24rpx;
  border-radius: 16rpx;
  background-color: var(--hm-bg-muted, #f1f5f9);
  font-size: 26rpx;
  color: var(--hm-text-primary, #1e293b);
}

.hm-form-upload-btn {
  padding: 14rpx 28rpx;
  border-radius: 999px;
  background-color: var(--hm-color-brand-subtle, #eff6ff);
  color: var(--hm-color-brand, #2563eb);
  font-size: 26rpx;
  font-weight: 500;
}

.hm-thumb-list {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.hm-thumb-img {
  width: 120rpx;
  height: 120rpx;
  border-radius: 16rpx;
}

.hm-topic-box {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.hm-topic-input-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.hm-topic-insert-btn {
  height: 72rpx;
  padding: 0 28rpx;
  border-radius: 16rpx;
  background-color: var(--hm-color-brand, #2563eb);
  color: #ffffff;
  font-size: 26rpx;
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.hm-topic-list {
  display: flex;
  flex-wrap: wrap;
  gap: 14rpx;
}

.hm-topic-chip {
  padding: 10rpx 22rpx;
  border-radius: 999px;
  background-color: var(--hm-bg-muted, #f1f5f9);
  color: var(--hm-text-secondary, #475569);
  font-size: 24rpx;
}

.hm-topic-empty {
  font-size: 24rpx;
  color: var(--hm-text-muted, #94a3b8);
}
</style>
