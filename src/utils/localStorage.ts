export interface CachedData<T> {
  data: T;
  timestamp: number;
  expiry: number;
}

const CACHE_PREFIX = 'health-monitor-';
const DEFAULT_CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export const localStorage = {
  set<T>(key: string, data: T, cacheDuration = DEFAULT_CACHE_DURATION): void {
    try {
      const cachedData: CachedData<T> = {
        data,
        timestamp: Date.now(),
        expiry: Date.now() + cacheDuration
      };
      window.localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(cachedData));
    } catch (error) {
      console.warn('Failed to cache data:', error);
    }
  },

  get<T>(key: string): T | null {
    try {
      const item = window.localStorage.getItem(CACHE_PREFIX + key);
      if (!item) return null;

      const cachedData: CachedData<T> = JSON.parse(item);
      
      // Check if cache is expired
      if (Date.now() > cachedData.expiry) {
        window.localStorage.removeItem(CACHE_PREFIX + key);
        return null;
      }

      return cachedData.data;
    } catch (error) {
      console.warn('Failed to retrieve cached data:', error);
      return null;
    }
  },

  remove(key: string): void {
    try {
      window.localStorage.removeItem(CACHE_PREFIX + key);
    } catch (error) {
      console.warn('Failed to remove cached data:', error);
    }
  },

  clear(): void {
    try {
      const keys = Object.keys(window.localStorage);
      keys.forEach(key => {
        if (key.startsWith(CACHE_PREFIX)) {
          window.localStorage.removeItem(key);
        }
      });
    } catch (error) {
      console.warn('Failed to clear cache:', error);
    }
  },

  isExpired(key: string): boolean {
    try {
      const item = window.localStorage.getItem(CACHE_PREFIX + key);
      if (!item) return true;

      const cachedData: CachedData<any> = JSON.parse(item);
      return Date.now() > cachedData.expiry;
    } catch (error) {
      return true;
    }
  }
};