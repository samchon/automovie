import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IInspectionClock } from "./IInspectionClock";
import type { IInspectionCosts } from "./IInspectionCosts";
import { createInspectionClock } from "./createInspectionClock";

describe("createInspectionClock", (): void => {
  let time: number = 0;
  function start(costs: IInspectionCosts, still: boolean): IInspectionClock {
    return createInspectionClock({ milliseconds: 4, still, costs, now: (): number => time });
  }

  test("refuses work that its measured cost would carry past the share", (): void => {
    const costs: IInspectionCosts = { units: new Map(), debt: 0 };
    const first: IInspectionClock = start(costs, false);
    // Nothing is known about the first unit, so it runs and is measured.
    assert.equal(first.expired({ kind: "vertex", count: 100 }), false);
    time += 1;
    assert.equal(first.expired({ kind: "vertex", count: 300 }), false);
    time += 2;
    assert.equal(first.expired({ kind: "vertex", count: 300 }), true);
    assert.equal(first.expired({ kind: "vertex", count: 100 }), false);
    time += 1;
    first.finish();
    assert.equal(start(costs, false).expired({ kind: "vertex", count: 1_000 }), true);
  });

  test("lets the first unit of a still picture run whatever it costs", (): void => {
    const costs: IInspectionCosts = { units: new Map([["placement", 50]]), debt: 90 };
    const clock: IInspectionClock = start(costs, true);
    assert.equal(clock.skipped, false);
    assert.equal(clock.expired({ kind: "placement", count: 1 }), false);
    time += 50;
    assert.equal(clock.expired(), true);
    assert.equal(clock.expired({ kind: "placement", count: 1 }), true);
    clock.finish();
    assert.equal(costs.debt, 0);
  });

  test("pays an excess of playback back in the next frames", (): void => {
    const costs: IInspectionCosts = { units: new Map(), debt: 0 };
    const long: IInspectionClock = start(costs, false);
    time += 11;
    long.finish();
    const skipped: boolean[] = [];
    for (let i: number = 0; i < 3; ++i) {
      const clock: IInspectionClock = start(costs, false);
      skipped.push(clock.skipped);
      clock.finish();
    }
    // Seven milliseconds too many take one whole share and most of another.
    assert.deepEqual(skipped, [true, false, false]);
    assert.equal(costs.debt, 0);
  });
});
