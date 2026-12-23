import { ref, computed, watch, nextTick, onMounted, onUnmounted, type Ref, type ComponentPublicInstance } from 'vue';

const MAX_KB_STORAGE_KEY = 'hm_max_kb_height';

interface KeyboardChangeEvent {
  height?: number;
}

export interface UseToolbarKeyboardOptions {
  isIdleEmpty: Ref<boolean>;
  isSubInputFocused: Ref<boolean>;
  getProxy: () => ComponentPublicInstance | null | undefined;
  onKeyboardChange?: (e: KeyboardChangeEvent) => void;
}

/**
 * 管理灵动胶囊岛的键盘高度监听、实测视口差额校准以及空态切编辑态时的原地淡出/淡入状态机
 */
export function useToolbarKeyboard(options: UseToolbarKeyboardOptions) {
  const { isIdleEmpty, isSubInputFocused, getProxy, onKeyboardChange } = options;

  const keyboardHeight = ref(0);
  const maxKeyboardHeight = ref(0);
  const baseWinHeight = ref(0);
  const statusBarHeight = ref(0);
  const isAndroid = ref(false);
  const keyboardLiftPx = ref(0);
  const isDockHidden = ref(false);
  const holdIdleForFade = ref(false);
  const idleBottomPx = ref(0);
  const restBottomPx = ref(0);

  let keyboardMeasureTimer: ReturnType<typeof setTimeout> | null = null;
  let dockRevealFallbackTimer: ReturnType<typeof setTimeout> | null = null;

  const clearMeasureTimer = () => {
    if (keyboardMeasureTimer) {
      clearTimeout(keyboardMeasureTimer);
      keyboardMeasureTimer = null;
    }
  };

  const clearRevealFallbackTimer = () => {
    if (dockRevealFallbackTimer) {
      clearTimeout(dockRevealFallbackTimer);
      dockRevealFallbackTimer = null;
    }
  };

  const computedBottomPx = computed(() => {
    if (isIdleEmpty.value || holdIdleForFade.value) {
      return idleBottomPx.value;
    }
    if (isSubInputFocused.value && keyboardHeight.value > 0) {
      return keyboardHeight.value + 12;
    }
    if (keyboardLiftPx.value > 0) {
      return keyboardLiftPx.value + 12;
    }
    return restBottomPx.value;
  });

  const dockPositionStyle = computed(() => {
    // 空态居中展示（无键盘，位置稳定）
    if (isIdleEmpty.value) {
      return {
        bottom:
          idleBottomPx.value > 0
            ? `${idleBottomPx.value}px`
            : 'calc(env(safe-area-inset-bottom) + 37vh)',
        transition: 'bottom 0.36s cubic-bezier(0.16, 1, 0.3, 1)',
      };
    }
    // 淡出期间原地保持 idleBottomPx，绝不先跳到底部再淡出
    if (holdIdleForFade.value) {
      return {
        bottom:
          idleBottomPx.value > 0
            ? `${idleBottomPx.value}px`
            : 'calc(env(safe-area-inset-bottom) + 37vh)',
      };
    }
    // 仅二级面板 <input :adjust-position="false"> 聚焦时由 CSS 抬高
    if (isSubInputFocused.value && keyboardHeight.value > 0) {
      return {
        bottom: `${keyboardHeight.value + 12}px`,
        transition: 'bottom 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
      };
    }
    // 编辑态：原生已推起时保持 restBottomPx；未推起时仅补实测差额
    if (keyboardLiftPx.value > 0) {
      return {
        bottom: `${keyboardLiftPx.value + 12}px`,
      };
    }
    return {
      bottom:
        restBottomPx.value > 0
          ? `${restBottomPx.value}px`
          : 'calc(env(safe-area-inset-bottom) + 16px)',
      transition:
        keyboardHeight.value > 0 || isDockHidden.value
          ? 'none'
          : 'bottom 0.36s cubic-bezier(0.16, 1, 0.3, 1)',
    };
  });

  watch(isIdleEmpty, (newVal, oldVal) => {
    if (oldVal && !newVal && keyboardHeight.value <= 0) {
      isDockHidden.value = true;
      holdIdleForFade.value = true;
      clearRevealFallbackTimer();
      dockRevealFallbackTimer = setTimeout(() => {
        dockRevealFallbackTimer = null;
        holdIdleForFade.value = false;
        nextTick(() => {
          isDockHidden.value = false;
        });
      }, 550);
    }
  });

  const initLayoutMetrics = () => {
    try {
      const info = typeof uni.getWindowInfo === 'function' ? uni.getWindowInfo() : null;
      const dev = typeof uni.getDeviceInfo === 'function' ? uni.getDeviceInfo() : null;
      const winH = info?.windowHeight ?? 0;
      statusBarHeight.value = info?.statusBarHeight ?? 0;
      isAndroid.value = dev?.platform === 'android';

      try {
        const savedMax = Number(uni.getStorageSync(MAX_KB_STORAGE_KEY) || 0);
        if (Number.isFinite(savedMax) && savedMax > 0) {
          maxKeyboardHeight.value = savedMax;
        }
      } catch {
        // ignore storage read error
      }

      const safeBottom =
        info?.safeAreaInsets?.bottom ??
        (info?.screenHeight && info?.safeArea?.bottom
          ? Math.max(0, info.screenHeight - info.safeArea.bottom)
          : 0);

      if (winH > 0) {
        baseWinHeight.value = winH;
        idleBottomPx.value = Math.round(winH * 0.37) + safeBottom;
        restBottomPx.value = 16 + safeBottom;
      }
    } catch {
      // ignore window info error
    }
  };

  const handleKeyboardChange = (e: KeyboardChangeEvent) => {
    const h = e?.height ?? 0;
    keyboardHeight.value = h;
    onKeyboardChange?.(e);
    clearMeasureTimer();
    clearRevealFallbackTimer();

    if (h <= 0) {
      keyboardLiftPx.value = 0;
      holdIdleForFade.value = false;
      isDockHidden.value = false;
      return;
    }

    if (h > maxKeyboardHeight.value) {
      maxKeyboardHeight.value = h;
      try {
        uni.setStorageSync(MAX_KB_STORAGE_KEY, h);
      } catch {
        // ignore storage write error
      }
    }

    if (isIdleEmpty.value || isSubInputFocused.value) {
      holdIdleForFade.value = false;
      isDockHidden.value = false;
      return;
    }

    // 等待原生视口稳定后实测 rect.bottom + applied，先切到准确位置（仍隐藏）再淡入展示
    keyboardMeasureTimer = setTimeout(() => {
      keyboardMeasureTimer = null;
      if (keyboardHeight.value <= 0 || isSubInputFocused.value) {
        holdIdleForFade.value = false;
        isDockHidden.value = false;
        return;
      }
      const applied = computedBottomPx.value;
      const proxy = getProxy();
      const query = proxy ? uni.createSelectorQuery().in(proxy) : uni.createSelectorQuery();
      query
        .select('.hm-toolbar-wrap')
        .boundingClientRect((rect) => {
          const rectObj = rect as { bottom?: number } | null;
          const bottom = Math.round(rectObj?.bottom ?? -1);
          if (bottom > 0 && baseWinHeight.value > 0) {
            const nativePushed = Math.max(0, baseWinHeight.value - (bottom + applied));
            const remaining = Math.max(0, keyboardHeight.value - nativePushed);
            // 结合本地持久化记录的真实键盘高度，仅在 Android 少报且未推起时补齐差额
            const deficit =
              remaining > 4 &&
              isAndroid.value &&
              nativePushed < 20 &&
              maxKeyboardHeight.value > keyboardHeight.value
                ? Math.min(statusBarHeight.value, maxKeyboardHeight.value - keyboardHeight.value)
                : 0;
            keyboardLiftPx.value = remaining > 4 ? remaining + deficit : 0;
          }
          holdIdleForFade.value = false;
          nextTick(() => {
            isDockHidden.value = false;
          });
        })
        .exec();
    }, 180);
  };

  onMounted(() => {
    initLayoutMetrics();
    // #ifndef H5
    uni.onKeyboardHeightChange(handleKeyboardChange);
    // #endif
  });

  onUnmounted(() => {
    clearMeasureTimer();
    clearRevealFallbackTimer();
    // #ifndef H5
    uni.offKeyboardHeightChange(handleKeyboardChange);
    // #endif
  });

  return {
    keyboardHeight,
    isDockHidden,
    dockPositionStyle,
  };
}
