import type { WeatherIconKind } from '@/utils/iconUtil';
import regionCoordsJson from '@/data/regionCoords.json';

export interface SimpleWeatherInfo {
  label: string;
  temperature: number;
  iconKind: WeatherIconKind;
  updatedAt: number;
  regionCode?: string;
}

export interface WeatherRegion {
  names: [string, string, string];
  codes: [string, string, string];
  lat: number;
  lon: number;
}

interface OpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    weather_code?: number;
  };
}

const REGION_COORDS: Record<string, number[]> = regionCoordsJson;
const WEATHER_CACHE_KEY = 'hm_weather_cache_v1';
const WEATHER_REGION_KEY = 'hm_weather_region_v1';
const CACHE_TTL_MS = 30 * 60 * 1000;
const FALLBACK_COORDS: [number, number] = [31.23, 121.47];
const DEFAULT_NAMES: [string, string, string] = ['上海市', '上海市', '黄浦区'];
const DEFAULT_CODES: [string, string, string] = ['310000', '310100', '310101'];

function mapWmoCode(code: number): { label: string; iconKind: WeatherIconKind } {
  if (code === 0) return { label: '晴', iconKind: 'sun' };
  if (code === 1 || code === 2) return { label: '多云', iconKind: 'cloud' };
  if (code === 3) return { label: '阴', iconKind: 'cloud' };
  if (code === 45 || code === 48) return { label: '雾', iconKind: 'cloud' };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return { label: '雨', iconKind: 'rain' };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { label: '雪', iconKind: 'snow' };
  }
  if (code >= 95 && code <= 99) {
    return { label: '雷雨', iconKind: 'storm' };
  }
  return { label: '多云', iconKind: 'cloud' };
}

export function resolveRegionCoords(codes: string[]): [number, number] {
  for (let i = codes.length - 1; i >= 0; i--) {
    const code = codes[i];
    const pair = code ? REGION_COORDS[code] : undefined;
    if (pair && pair.length >= 2) {
      return [pair[0], pair[1]];
    }
  }
  return FALLBACK_COORDS;
}

export function formatRegionDisplayName(names: string[]): string {
  const [province = '', city = '', district = ''] = names;
  const primary = !city || city === '市辖区' || city === '县' ? province : city;
  if (district && district !== primary) {
    return `${primary} ${district}`;
  }
  return primary || district || '上海市 黄浦区';
}

export function getSelectedWeatherRegion(): WeatherRegion {
  try {
    const raw = uni.getStorageSync(WEATHER_REGION_KEY) as Partial<WeatherRegion> | '';
    if (
      raw &&
      typeof raw === 'object' &&
      Array.isArray(raw.names) &&
      raw.names.length === 3 &&
      Array.isArray(raw.codes) &&
      raw.codes.length === 3
    ) {
      const [lat, lon] = resolveRegionCoords(raw.codes);
      return {
        names: [String(raw.names[0]), String(raw.names[1]), String(raw.names[2])],
        codes: [String(raw.codes[0]), String(raw.codes[1]), String(raw.codes[2])],
        lat: typeof raw.lat === 'number' ? raw.lat : lat,
        lon: typeof raw.lon === 'number' ? raw.lon : lon,
      };
    }
  } catch {
    // 忽略读取异常
  }
  const [lat, lon] = resolveRegionCoords(DEFAULT_CODES);
  return {
    names: [...DEFAULT_NAMES] as [string, string, string],
    codes: [...DEFAULT_CODES] as [string, string, string],
    lat,
    lon,
  };
}

export function saveSelectedWeatherRegion(
  names: [string, string, string],
  codes: [string, string, string]
): WeatherRegion {
  const [lat, lon] = resolveRegionCoords(codes);
  const region: WeatherRegion = { names, codes, lat, lon };
  try {
    uni.setStorageSync(WEATHER_REGION_KEY, region);
    uni.removeStorageSync(WEATHER_CACHE_KEY);
  } catch {
    // 忽略本地存储异常
  }
  return region;
}

function getCachedWeather(regionCode: string): SimpleWeatherInfo | null {
  try {
    const raw = uni.getStorageSync(WEATHER_CACHE_KEY) as SimpleWeatherInfo | '';
    if (!raw || typeof raw !== 'object') return null;
    if (raw.regionCode !== regionCode) return null;
    if (Date.now() - raw.updatedAt > CACHE_TTL_MS) return null;
    return raw;
  } catch {
    return null;
  }
}

function saveWeatherCache(info: SimpleWeatherInfo): void {
  try {
    uni.setStorageSync(WEATHER_CACHE_KEY, info);
  } catch {
    // 忽略本地缓存异常
  }
}

/**
 * 获取当前简明天气（基于 Open-Meteo 免费公开接口，带 30 分钟本地缓存）
 */
export async function fetchSimpleWeather(): Promise<SimpleWeatherInfo | null> {
  const region = getSelectedWeatherRegion();
  const regionCode = region.codes[2] || region.codes[1] || region.codes[0];
  const cached = getCachedWeather(regionCode);
  if (cached) return cached;

  return new Promise((resolve) => {
    uni.request({
      url: `https://api.open-meteo.com/v1/forecast?latitude=${region.lat}&longitude=${region.lon}&current=temperature_2m,weather_code&timezone=auto`,
      method: 'GET',
      timeout: 5000,
      success: (res) => {
        const body = res?.data as OpenMeteoResponse | undefined;
        const temp = body?.current?.temperature_2m;
        const code = body?.current?.weather_code;
        if (typeof temp !== 'number' || typeof code !== 'number') {
          resolve(null);
          return;
        }
        const { label, iconKind } = mapWmoCode(code);
        const info: SimpleWeatherInfo = {
          label,
          temperature: Math.round(temp),
          iconKind,
          updatedAt: Date.now(),
          regionCode,
        };
        saveWeatherCache(info);
        resolve(info);
      },
      fail: () => {
        resolve(null);
      },
    });
  });
}
