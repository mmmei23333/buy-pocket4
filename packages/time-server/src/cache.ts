export interface CacheEntry<T> {
  value: T;
  cachedAt: number;
}

export interface TimeCache {
  isFresh(): boolean;
  get(): CacheEntry<CachedTime> | null;
  set(value: CachedTime): void;
}

export interface CachedTime {
  taobaoTime: { unix: number; raw: string };
  ntpOffset: { offsetMs: number; precisionMs: number };
}

export function createCache(ttlMs: number): TimeCache {
  let entry: CacheEntry<CachedTime> | null = null;

  return {
    isFresh(): boolean {
      if (!entry) return false;
      return Date.now() - entry.cachedAt < ttlMs;
    },

    get(): CacheEntry<CachedTime> | null {
      if (!entry || !this.isFresh()) return null;
      return entry;
    },

    set(value: CachedTime): void {
      entry = { value, cachedAt: Date.now() };
    },
  };
}
