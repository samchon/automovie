import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IWayMiss } from "./IWayMiss";
import type { IWaySearch } from "./IWaySearch";
import { findRun } from "./findRun";
import { findWay } from "./findWay";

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

  test("W47: findWay reuses declared poses from prepareWaySearch without re-evaluating pose on zero departures", (): void => {
    const sphere = {
      id: "ball",
      kind: "sphere" as const,
      material: "wood",
      radius: 0.1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: null, solids: [sphere] },
        { parent: -1, line: null, solids: [sphere] },
      ],
    });
    assert.equal(prepared.success, true);
    const seconds: number[] = Array.from({ length: 20 }, (_, i) => i * 0.05);

    // Clear declared trajectory: pose must be called exactly once per second (20 calls, not 40).
    let clearPoseCalls: number = 0;
    const clear = findWay({
      bodies: prepared.value,
      seconds,
      freedoms: [{ cost: 1 }],
      stages: [{ until: Infinity, pairs: [{ type: "apart", a: 0, b: 1, gap: 0.05 }] }],
      slack: 0.001,
      pose(second, departure, out) {
        ++clearPoseCalls;
        out.set([second, departure[0]!, 0, 0, 0, 0, 1], 0);
        out.set([0.5, 1.0, 0, 0, 0, 0, 1], 7);
        return true;
      },
      lean(_second, _departure, link, _point, out) {
        out.fill(0);
        if (link === 0) out[1] = 1;
      },
      hold() {},
    });
    assert.equal(clear.success, true);
    assert.equal(clear.value.left, null);
    assert.equal(clear.value.departures.length, 0);
    assert.equal(clearPoseCalls, 20, `expected 20 pose calls (1 per second), got ${clearPoseCalls}`);

    // Positive control: colliding mid-trajectory triggers attempt(...) and finds a departure.
    let collidePoseCalls: number = 0;
    const avoided = findWay({
      bodies: prepared.value,
      seconds,
      freedoms: [{ cost: 1 }],
      stages: [{ until: Infinity, pairs: [{ type: "apart", a: 0, b: 1, gap: 0.05 }] }],
      slack: 0.001,
      pose(second, departure, out) {
        ++collidePoseCalls;
        out.set([second, departure[0]!, 0, 0, 0, 0, 1], 0);
        out.set([0.5, 0, 0, 0, 0, 0, 1], 7);
        return true;
      },
      lean(_second, _departure, link, _point, out) {
        out.fill(0);
        if (link === 0) out[1] = 1;
      },
      hold() {},
    });
    assert.equal(avoided.success, true);
    assert.equal(avoided.value.left, null);
    assert.ok(avoided.value.departures.length > 0);
    assert.ok(collidePoseCalls > 20, `expected colliding positive control to evaluate candidate departures, got ${collidePoseCalls}`);
  });
});
