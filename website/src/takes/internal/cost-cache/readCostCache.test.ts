import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { ICostCache } from "./ICostCache";
import { createCostCache } from "./createCostCache";
import { readCostCache } from "./readCostCache";
import { writeCostCache } from "./writeCostCache";

describe("readCostCache", () => {
  test("reads a retained value and spares it from the next eviction", () => {
    const cache: ICostCache<string> = createCostCache(100, 2);
    writeCostCache(cache, "a", "A", 10);
    writeCostCache(cache, "b", "B", 10);
    assert.equal(readCostCache(cache, "a"), "A");
    assert.deepEqual([...cache.entries.keys()], ["b", "a"]);

    writeCostCache(cache, "c", "C", 10);
    assert.deepEqual([...cache.entries.keys()], ["a", "c"]);
    assert.equal(cache.cost, 20);
  });

  test("reads nothing for a key it does not retain and keeps the order", () => {
    const cache: ICostCache<string> = createCostCache(100, 2);
    writeCostCache(cache, "a", "A", 10);
    writeCostCache(cache, "b", "B", 10);
    assert.equal(readCostCache(cache, "z"), undefined);
    assert.deepEqual([...cache.entries.keys()], ["a", "b"]);
  });
});
