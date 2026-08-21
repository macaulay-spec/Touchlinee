// ─────────────────────────────────────────────────────────────
// In-memory TTL cache with stale-while-revalidate semantics.
// Swappable for Redis in production (spec §19/§38) — the
// interface is all the callers depend on.
// ─────────────────────────────────────────────────────────────

interface Entry<T> {
  value: T;
  expiresAt: number;
}

const store = new Map<string, Entry<unknown>>();

export interface CacheOptions {
  /** TTL in milliseconds. */
  ttl: number;
}

/** Get a value; returns `{ hit:false }` on miss or expiry. */
export function cacheGet<T>(key: string): { hit: boolean; value?: T } {
  const e = store.get(key);
  if (!e) return { hit: false };
  if (Date.now() > e.expiresAt) {
    store.delete(key);
    return { hit: false };
  }
  return { hit: true, value: e.value as T };
}

/** Get a value ignoring expiry (for stale-while-revalidate). */
export function cacheGetStale<T>(key: string): { hit: boolean; value?: T } {
  const e = store.get(key);
  if (!e) return { hit: false };
  return { hit: true, value: e.value as T };
}

export function cacheSet<T>(key: string, value: T, ttl: number): void {
  store.set(key, { value, expiresAt: Date.now() + ttl });
}

export function cacheDelete(key: string): void {
  store.delete(key);
}

/** Number of live entries (for /admin metrics). */
export function cacheSize(): number {
  let n = 0;
  for (const [, e] of store) {
    if (Date.now() <= e.expiresAt) n++;
  }
  return n;
}

export function cacheStats() {
  return {
    entries: store.size,
    live: cacheSize(),
    keys: Array.from(store.keys()),
  };
}
