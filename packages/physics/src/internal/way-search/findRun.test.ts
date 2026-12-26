import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IWayMiss } from "./IWayMiss";
import type { IWaySearch } from "./IWaySearch";
import { findRun } from "./findRun";

describe("findRun linear scaling and equal-depth tie breaking", (): void => {
  test("grows linearly in getter visits on endpoint-blocked misses and keeps first equal-depth winner", (): void => {
    const visits: number[] = [];
    for (const n of [32, 64, 128]) {
      const search = { seconds: Float64Array.from({ length: n + 4 }, (_, i) => i * 0.01) } as unknown as IWaySearch;
      let getterVisits: number = 0;
      const misses: IWayMiss[] = [];
      // Build n endpoint-blocked misses on index 0 covering at = 0 .. n-1 (blocked at start = 0),
      // followed by two interior equal-depth winners on index 1 at n+1 and n+2.
      for (let i: number = 0; i < n; ++i) {
        const atVal: number = i;
        misses.push({
          get index(): number { ++getterVisits; return 0; },
          get at(): number { ++getterVisits; return atVal; },
          missing: 10 - i * 0.01,
        } as unknown as IWayMiss);
      }
      misses.push(
        {
          get index(): number { ++getterVisits; return 1; },
          get at(): number { ++getterVisits; return n + 1; },
          missing: 0.5,
        } as unknown as IWayMiss,
        {
          get index(): number { ++getterVisits; return 2; },
          get at(): number { ++getterVisits; return n + 2; },
          missing: 0.5,
        } as unknown as IWayMiss,
      );
      const found = findRun(search, misses);
      assert.ok(found !== null);
      assert.equal(found.deepest.index, 1, "must keep first equal-depth interior winner");
      assert.equal(found.from, n);
      assert.equal(found.to, n + 2);
      visits.push(getterVisits);
    }
    // Strictly linear ratio: visits(64)/visits(32) <= 2.2 and visits(128)/visits(64) <= 2.2 (quadratic would be ~4x).
    assert.ok(visits[1]! / visits[0]! < 2.2, `expected linear scaling 32->64, got ${visits[0]} -> ${visits[1]}`);
    assert.ok(visits[2]! / visits[1]! < 2.2, `expected linear scaling 64->128, got ${visits[1]} -> ${visits[2]}`);
  });
});
