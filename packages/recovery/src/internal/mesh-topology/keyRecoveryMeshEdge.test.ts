import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { keyRecoveryMeshEdge } from "./keyRecoveryMeshEdge";
import { readRecoveryMeshEdge } from "./readRecoveryMeshEdge";

describe("keyRecoveryMeshEdge", (): void => {
  test("numbers every undirected pair once, in both orders", (): void => {
    const keys: Set<number> = new Set();
    for (let high: number = 0; high < 60; high++)
      for (let low: number = 0; low <= high; low++) {
        const key: number = keyRecoveryMeshEdge(low, high);
        assert.equal(keyRecoveryMeshEdge(high, low), key);
        assert.deepEqual(readRecoveryMeshEdge(key), [low, high]);
        keys.add(key);
      }
    assert.equal(keys.size, (60 * 61) / 2);
  });

  test("gives the pair back at the largest exact vertex address", (): void => {
    // The largest n with n * n + n below 2^53.
    const high: number = 94_906_264;
    assert.ok(high * high + high < 2 ** 53);
    for (const low of [0, 1, high - 1, high])
      assert.deepEqual(readRecoveryMeshEdge(keyRecoveryMeshEdge(high, low)), [low, high]);
  });
});
