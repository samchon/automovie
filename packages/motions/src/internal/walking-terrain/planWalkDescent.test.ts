import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IWalkDescentPlan } from "./IWalkDescentPlan";
import { planWalkDescent } from "./planWalkDescent";

function near(actual: number, expected: number, tolerance: number): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} against ${expected}`);
}

test("finds the late-swing sample that asks the most, with its slope and bend", () => {
  // A need peaking at three quarters of the swing, one of the samples.
  const plan: IWalkDescentPlan = planWalkDescent((u: number): number => 1 - (u - 0.75) ** 2);
  assert.equal(plan.end, 0.75);
  assert.equal(plan.need, 1);
  near(plan.rate, 0, 1e-9);
  near(plan.bend, -2, 1e-6);
});

test("keeps the strike where the need rises to it", () => {
  const plan: IWalkDescentPlan = planWalkDescent((u: number): number => 2 * u);
  assert.equal(plan.end, 1);
  assert.equal(plan.need, 2);
  near(plan.rate, 2, 1e-9);
  near(plan.bend, 0, 1e-6);
});

test("ignores the swing's first quarters", () => {
  // The need peaks before the search starts at five eighths.
  const plan: IWalkDescentPlan = planWalkDescent((u: number): number => (u < 0.6 ? 10 : 0));
  assert.equal(plan.end, 1);
  assert.equal(plan.need, 0);
});
