import type { ICostCache } from "./ICostCache";
import type { ICostCacheEntry } from "./ICostCacheEntry";

/**
 * Read a retained value and mark it the most recently used.
 *
 * After Gaffer `include/Gaffer/Private/IECorePreview/LRUCache.inl`:
 * `LRUCache::get` returns a cached value and calls `Serial::push`, which
 * relocates its item to the end of the recency list.
 *
 * @param cache The cache.
 * @param key The value's key.
 * @returns The value, or undefined when it is not retained.
 */
export function readCostCache<Value>(
  cache: ICostCache<Value>,
  key: string,
): Value | undefined {
  const entry: ICostCacheEntry<Value> | undefined = cache.entries.get(key);
  if (entry === undefined) return undefined;
  cache.entries.delete(key);
  cache.entries.set(key, entry);
  return entry.value;
}
