import type { ICostCache } from "./ICostCache";
import type { ICostCacheEntry } from "./ICostCacheEntry";

/**
 * Retain a value as the most recently used, then evict the least recently
 * used entries until the cache fits its cost and entry budgets.
 *
 * An evicted value stays valid for whoever already holds it; the cache only
 * stops holding it.
 *
 * After Gaffer `include/Gaffer/Private/IECorePreview/LRUCache.inl`:
 * `LRUCache::setInternal` erases the key's previous value and refuses a value
 * costlier than the whole budget, and `LRUCache::limitCost` pops the least
 * recently used item (`Serial::pop`) while the total cost exceeds the budget.
 * The entry budget follows OpenUSD `pxr/exec/vdf/lruCache.h`:
 * `VdfLRUCache::Lookup` never grows past its fixed capacity and reuses the
 * least recently used entry instead.
 *
 * @param cache The cache.
 * @param key The value's key.
 * @param value The value.
 * @param cost Its cost, in the cache's unit.
 * @returns Whether the cache retained it.
 */
export function writeCostCache<Value>(
  cache: ICostCache<Value>,
  key: string,
  value: Value,
  cost: number,
): boolean {
  const previous: ICostCacheEntry<Value> | undefined = cache.entries.get(key);
  if (previous !== undefined) {
    cache.entries.delete(key);
    cache.cost -= previous.cost;
  }
  if (cost > cache.maxCost) return false;

  cache.entries.set(key, { value, cost });
  cache.cost += cost;
  for (const [oldest, entry] of cache.entries) {
    if (cache.cost <= cache.maxCost && cache.entries.size <= cache.maxEntries)
      break;
    cache.entries.delete(oldest);
    cache.cost -= entry.cost;
  }
  return true;
}
