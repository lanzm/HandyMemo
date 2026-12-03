export type ThemeMode = 'dark' | 'light';

const THEME_STORAGE_KEY = 'hm_theme';

export const getInitialTheme = (): ThemeMode => {
  try {
    const savedTheme = uni.getStorageSync(THEME_STORAGE_KEY);
    if (savedTheme === 'dark' || savedTheme === 'light') {
      return savedTheme;
    }
    const appBase =
      typeof (uni as unknown as { getAppBaseInfo?: () => { theme?: string } }).getAppBaseInfo === 'function'
        ? (uni as unknown as { getAppBaseInfo: () => { theme?: string } }).getAppBaseInfo()
        : null;
    const systemTheme = appBase?.theme ?? uni.getSystemInfoSync?.()?.theme;
    return systemTheme === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

export const saveThemeMode = (theme: ThemeMode): void => {
  try {
    uni.setStorageSync(THEME_STORAGE_KEY, theme);
  } catch (err) {
    console.error('saveThemeMode failed:', err);
  }
};

export const setNavigationBarTheme = (theme: ThemeMode): void => {
  if (theme === 'dark') {
    uni.setNavigationBarColor({
      frontColor: '#ffffff',
      backgroundColor: '#09090B',
      animation: { duration: 200, timingFunc: 'linear' },
    });
  } else {
    uni.setNavigationBarColor({
      frontColor: '#000000',
      backgroundColor: '#FFFFFF',
      animation: { duration: 200, timingFunc: 'linear' },
    });
  }
};
