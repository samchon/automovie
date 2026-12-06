import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { ICostCache } from "./ICostCache";
import { createCostCache } from "./createCostCache";

describe("createCostCache", () => {
  test("starts empty at zero cost under the given limits, with entries of its own", () => {
    const first: ICostCache<string> = createCostCache(64, 3);
    const second: ICostCache<string> = createCostCache(64, 3);
    assert.equal(first.entries.size, 0);
    assert.equal(first.cost, 0);
    assert.equal(first.maxCost, 64);
    assert.equal(first.maxEntries, 3);
    assert.notEqual(first.entries, second.entries);
  });
});
