import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ICostCache } from "./ICostCache";
import { createCostCache } from "./createCostCache";
import { writeCostCache } from "./writeCostCache";

function keys(cache: ICostCache<string>): string[] {
  return [...cache.entries.keys()];
}

describe("writeCostCache", () => {
  test("evicts the least recently used entries until the total cost fits", () => {
    const cache: ICostCache<string> = createCostCache(100, 10);
    assert.equal(writeCostCache(cache, "a", "A", 40), true);
    assert.equal(writeCostCache(cache, "b", "B", 40), true);
    assert.equal(writeCostCache(cache, "c", "C", 40), true);
    assert.deepEqual(keys(cache), ["b", "c"]);
    assert.equal(cache.cost, 80);

    // A value that costs the whole budget alone evicts everything else.
    assert.equal(writeCostCache(cache, "d", "D", 100), true);
    assert.deepEqual(keys(cache), ["d"]);
    assert.equal(cache.cost, 100);
  });

  test("evicts the least recently used entries past the entry count, at no cost", () => {
    const cache: ICostCache<string> = createCostCache(1000, 2);
    for (const key of ["a", "b", "c"]) writeCostCache(cache, key, key, 0);
    assert.deepEqual(keys(cache), ["b", "c"]);
    assert.equal(cache.cost, 0);
  });

  test("refuses a value costlier than the budget and drops the key's previous value", () => {
    const cache: ICostCache<string> = createCostCache(100, 10);
    writeCostCache(cache, "a", "A", 30);
    writeCostCache(cache, "b", "B", 30);
    assert.equal(writeCostCache(cache, "a", "huge", 101), false);
    assert.deepEqual(keys(cache), ["b"]);
    assert.equal(cache.cost, 30);
  });

  test("replaces a key's value and cost and makes it the most recently used", () => {
    const cache: ICostCache<string> = createCostCache(100, 10);
    writeCostCache(cache, "a", "A", 10);
    writeCostCache(cache, "b", "B", 10);
    writeCostCache(cache, "a", "A2", 30);
    assert.deepEqual(keys(cache), ["b", "a"]);
    assert.equal(cache.cost, 40);
    assert.equal(cache.entries.get("a")?.value, "A2");
  });

  test("keeps two caches' values and evictions apart under one key", () => {
    const small: ICostCache<string> = createCostCache(50, 10);
    const large: ICostCache<string> = createCostCache(100, 10);
    writeCostCache(small, "a", "small A", 30);
    writeCostCache(large, "a", "large A", 30);
    writeCostCache(small, "b", "small B", 30);
    writeCostCache(large, "b", "large B", 30);
    // Only the smaller budget evicts its "a".
    assert.deepEqual(keys(small), ["b"]);
    assert.deepEqual(keys(large), ["a", "b"]);
    assert.deepEqual([small.cost, large.cost], [30, 60]);
    assert.equal(small.entries.get("b")?.value, "small B");
    assert.equal(large.entries.get("a")?.value, "large A");
    assert.equal(large.entries.get("b")?.value, "large B");
  });

  test("keeps the cost and the entries within their budgets over many distinct values", () => {
    const cache: ICostCache<string> = createCostCache(64, 5);
    let largest: number = 0;
    let most: number = 0;
    for (let i: number = 0; i < 1000; i++) {
      writeCostCache(cache, `k${i}`, `v${i}`, i % 3 === 0 ? 0 : 20);
      largest = Math.max(largest, cache.cost);
      most = Math.max(most, cache.entries.size);
    }
    assert.ok(largest <= 64, `cost ${largest}`);
    assert.equal(most, 5);
    // The cost is the sum of what the cache retains.
    let sum: number = 0;
    for (const { cost } of cache.entries.values()) sum += cost;
    assert.equal(cache.cost, sum);
    // The most recent five remain, 995 to 999, at 20 + 0 + 20 + 20 + 0.
    assert.deepEqual(keys(cache), ["k995", "k996", "k997", "k998", "k999"]);
    assert.equal(cache.cost, 60);
  });
});
