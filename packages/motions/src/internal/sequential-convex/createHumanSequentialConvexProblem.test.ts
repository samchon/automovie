import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";

import { createHumanSequentialConvexProblem } from "./createHumanSequentialConvexProblem";
import { prepareHumanSequentialConvexMinimise } from "./prepareHumanSequentialConvexMinimise";

const PARAMETERS: IAutoMovieMotionHumanSequentialConvex.IParameters = {
  improveRatioThreshold: 0.25,
  minTrustBoxSize: 1e-4,
  minApproxImprove: 1e-7,
  minApproxImproveFrac: 1e-7,
  maxIter: 40,
  trustShrinkRatio: 0.5,
  trustExpandRatio: 1.5,
  cntTolerance: 1e-4,
  maxMeritCoeffIncreases: 6,
  meritCoeffIncreaseRatio: 10,
  meritErrorCoeff: 10,
  trustBoxSize: 2,
};

describe("createHumanSequentialConvexProblem", () => {
  test("clamps variables to bounds and evaluates objective, equality and inequality violations", () => {
    const problem = createHumanSequentialConvexProblem({
      costs: [
        { f: (x) => (x[0]! - 1) ** 2 + (x[1]! - 2) ** 2, full: true },
      ],
      constraints: [
        // Equality: x0 + x1 - 5 = 0 -> violation |0 + 0 - 5| = 5.
        { g: (x) => [x[0]! + x[1]! - 5], equality: true },
        // Inequality: x0 - 2 <= 0 -> at x0 = 0, violation max(0, -2) = 0; at x0 = 4, violation 2.
        { g: (x) => [x[0]! - 2], equality: false },
      ],
      low: [-1, -1],
      high: [4, 4],
    });
    assert.deepEqual(problem.closest([-5, 10]), [-1, 4]);
    const atOrigin = problem.evaluate([0, 0]);
    assert.ok(Math.abs(atOrigin.objective - 5) < 1e-12);
    assert.ok(Math.abs(atOrigin.violation - 5) < 1e-12);
    assert.ok(Math.abs(atOrigin.greatest - 5) < 1e-12);

    const atFourZero = problem.evaluate([4, 0]);
    assert.ok(Math.abs(atFourZero.violation - 3) < 1e-12);
    assert.ok(Math.abs(atFourZero.greatest - 2) < 1e-12);
  });

  test("solves min (x0 - 3)^2 + (x1 - 3)^2 subject to x0 + x1 = 4 to the exact projection (2, 2)", () => {
    const problem = createHumanSequentialConvexProblem({
      costs: [{ f: (x) => (x[0]! - 3) ** 2 + (x[1]! - 3) ** 2, full: true }],
      constraints: [{ g: (x) => [x[0]! + x[1]! - 4], equality: true }],
      low: [-5, -5],
      high: [5, 5],
    });
    const result = prepareHumanSequentialConvexMinimise(problem, PARAMETERS)([0, 0]);
    assert.equal(result.status, "converged");
    assert.ok(Math.hypot(result.x[0]! - 2, result.x[1]! - 2) < 1e-3, `x=${JSON.stringify(result.x)}`);
  });
});
