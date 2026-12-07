import type { ICostCache } from "./ICostCache";

/**
 * An empty cost cache.
 *
 * @param maxCost The most total cost it retains.
 * @param maxEntries The most entries it retains.
 * @returns The cache.
 */
export function createCostCache<Value>(
  maxCost: number,
  maxEntries: number,
): ICostCache<Value> {
  return { entries: new Map(), cost: 0, maxCost, maxEntries };
}
