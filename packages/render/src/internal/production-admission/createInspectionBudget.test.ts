import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IInspectionClock } from "./IInspectionClock";
import type { IInspectionCosts } from "./IInspectionCosts";
import { createInspectionBudget } from "./createInspectionBudget";

describe("createInspectionBudget", (): void => {
  test("produces identical deterministic decisions independent of wall clock", (): void => {
    const run = (): boolean[] => {
      const costs: IInspectionCosts = { debt: 0 };
      const budget: IInspectionClock = createInspectionBudget({
        budget: 10,
        still: false,
        costs,
      });
      const results: boolean[] = [
        budget.skipped,
        budget.expired({ kind: "placement", count: 1 }), // 8 units -> 8 <= 10 (admitted)
        budget.expired({ kind: "camera-rays", count: 1 }), // +4 -> 12 > 10 (refused)
        budget.expired({ kind: "camera-planes", count: 1 }), // +2 -> 10 <= 10 (admitted)
        budget.expired(), // +1 -> 11 > 10 (refused)
      ];
      budget.finish();
      return results;
    };
    assert.deepEqual(run(), [false, false, true, false, true]);
    assert.deepEqual(run(), run());
  });

  test("always admits the first work unit on a still picture regardless of size", (): void => {
    const costs: IInspectionCosts = { debt: 50 };
    const budget: IInspectionClock = createInspectionBudget({
      budget: 4,
      still: true,
      costs,
    });
    assert.equal(budget.skipped, false);
    assert.equal(budget.expired({ kind: "vertex", count: 10_000 }), false);
    assert.equal(budget.expired(), true);
    assert.equal(budget.expired({ kind: "placement", count: 1 }), true);
    budget.finish();
    assert.equal(costs.debt, 0);
  });

  test("pays back excess playback debt deterministically across subsequent frames", (): void => {
    const costs: IInspectionCosts = { debt: 12 };
    const skipped: boolean[] = [];
    for (let i: number = 0; i < 4; ++i) {
      const frame: IInspectionClock = createInspectionBudget({
        budget: 5,
        still: false,
        costs,
      });
      skipped.push(frame.skipped);
      frame.finish();
    }
    // Debt 12 -> 7 (skip) -> 2 (skip) -> 0 (run, share=3) -> 0 (run, share=5).
    assert.deepEqual(skipped, [true, true, false, false]);
    assert.equal(costs.debt, 0);
  });
});
