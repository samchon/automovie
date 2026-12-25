import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryLimitedFit, IAutoMovieRecoveryLimitedProblem } from "@automovie/interface";

import { recoveryCancellation } from "../cancellation/recoveryCancellation";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { refineRecoveryLimitedState } from "./refineRecoveryLimitedState";

describe("refineRecoveryLimitedState", (): void => {
  /** The point of the unit disk and right of `left` that is nearest to a target. */
  function nearest(target: readonly [number, number], left: number, initial: number[]): IAutoMovieRecoveryLimitedProblem<number[]> {
    return {
      initial,
      residuals: ([x, y]) => [x! - target[0], y! - target[1]],
      limits: ([x, y]) => [x! * x! + y! * y! - 1, left - x!],
      differentiate: ([x, y]) => ({
        residuals: [[1, 0], [0, 1]],
        limits: [[2 * x!, 2 * y!], [-1, 0]],
        bends: [[[Math.SQRT2, 0], [0, Math.SQRT2]], []],
      }),
      move: (point, step) => point.map((value: number, axis: number): number => value + step[axis]!),
    };
  }
  function fit(problem: IAutoMovieRecoveryLimitedProblem<number[]>, indifference: number = 1e-9): IAutoMovieRecoveryLimitedFit<number[]> {
    return requireRecoveryValue(refineRecoveryLimitedState(problem, indifference, 500, (): undefined => undefined));
  }

  test("finds the constrained minimum and says how far it can be off", (): void => {
    for (const [target, left, expected] of [
      // On the disk, along the line to the target.
      [[2, 1], -2, [2 / Math.sqrt(5), 1 / Math.sqrt(5)]],
      // On the straight limit.
      [[-1, 0.2], 0.1, [0.1, 0.2]],
      // Where both meet.
      [[-1, 5], 0.6, [0.6, 0.8]],
      // Inside, where no limit matters.
      [[0.3, 0.4], 0, [0.3, 0.4]],
    ] as const) {
      const result: IAutoMovieRecoveryLimitedFit<number[]> = fit(nearest(target, left, [0.7, 0]));
      assert.ok(result.converged, result.termination);
      assert.ok(result.limits.every((value: number): boolean => value < 0));
      const least: number = ((expected[0] - target[0]) ** 2 + (expected[1] - target[1]) ** 2) / 2;
      // The gap is that of the exact center of the last stage, which is met within its own size.
      assert.ok(result.objective - least > -1e-12 && result.objective - least <= 2 * result.gap, `${result.objective - least} ${result.gap}`);
      assert.ok(Math.hypot(result.state[0]! - expected[0], result.state[1]! - expected[1]) < 1e-3, String(result.state));
    }
  });

  test("needs no bends, and solves a problem without limits", (): void => {
    const problem = nearest([2, 1], -2, [0.7, 0]);
    const straight = fit({ ...problem, differentiate: (at) => ({ ...problem.differentiate(at), bends: undefined }) }, 1e-6);
    assert.ok(straight.converged && Math.abs(straight.objective - (Math.sqrt(5) - 1) ** 2 / 2) < 1e-4, String(straight.objective));
    const free = fit({ ...problem, limits: () => [], differentiate: () => ({ residuals: [[1, 0], [0, 1]], limits: [] }) });
    assert.ok(Math.hypot(free.state[0]! - 2, free.state[1]! - 1) < 1e-6);
    assert.deepEqual([free.gap, free.limits], [0, []]);
  });

  test("refuses a start on a limit and passes a cancellation on", (): void => {
    assert.throws(() => fit(nearest([2, 1], 0.7, [0.7, 0])), { termination: "seed" });
    const stopped = recoveryCancellation("fit");
    let polls: number = 0;
    const ended = refineRecoveryLimitedState(nearest([2, 1], 0, [0.7, 0]), 1e-9, 500, () => (++polls === 5 ? stopped : undefined));
    assert.ok(!ended.success && ended.errors[0] === stopped.errors[0]);
    assert.equal(polls, 5);
  });

  test("ends on the relative tolerance of the objective when no gain is indifferent", (): void => {
    const near: IAutoMovieRecoveryLimitedFit<number[]> = fit(nearest([2, 1], 0, [0.7, 0]));
    for (const indifference of [0, -1]) {
      const strict: IAutoMovieRecoveryLimitedFit<number[]> = fit(nearest([2, 1], 0, [0.7, 0]), indifference);
      // Both lie within their gap of the same minimum.
      assert.ok(Math.abs(strict.objective - near.objective) <= 2 * (strict.gap + near.gap), `${strict.objective} ${near.objective}`);
    }
  });

  test("ends at the limit of the trials with the best state so far", (): void => {
    const ended = requireRecoveryValue(refineRecoveryLimitedState(nearest([2, 1], 0, [0.7, 0]), 1e-9, 2, (): undefined => undefined));
    assert.deepEqual([ended.converged, ended.termination, ended.iterations], [false, "iteration-budget", 2]);
    assert.ok(ended.gap > 1e-9);
  });
});
