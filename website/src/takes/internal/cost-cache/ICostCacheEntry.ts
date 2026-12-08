/** One retained value and the cost it holds against its cache's budget. */
export interface ICostCacheEntry<Value> {
  /** The value. */
  value: Value;

  /** Its cost, in the cache's unit. */
  cost: number;
}
