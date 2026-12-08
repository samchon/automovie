import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";

import { prepareHumanSequentialConvexMinimise } from "./prepareHumanSequentialConvexMinimise";

const PARAMETERS: IAutoMovieMotionHumanSequentialConvex.IParameters = {
  improveRatioThreshold: 0.25,
  minTrustBoxSize: 1e-4,
  minApproxImprove: 1e-6,
  minApproxImproveFrac: 1e-6,
  maxIter: 40,
  trustShrinkRatio: 0.5,
  trustExpandRatio: 1.5,
  cntTolerance: 1e-4,
  maxMeritCoeffIncreases: 5,
  meritCoeffIncreaseRatio: 10,
  meritErrorCoeff: 10,
  trustBoxSize: 1,
};

describe("prepareHumanSequentialConvexMinimise", () => {
  test("clamps the start to closest feasible point and converges to the analytic minimum of (x - 3)^2", () => {
    const minimise = prepareHumanSequentialConvexMinimise<
      number,
      IAutoMovieMotionHumanSequentialConvex.IEvaluation
    >(
      {
        closest: (x: number): number => Math.min(5, Math.max(-5, x)),
        evaluate: (x: number) => ({
          objective: (x - 3) ** 2,
          violation: 0,
          greatest: 0,
        }),
        convexify: (x: number) => ({
          solve: (box: number) => {
            const trial: number = Math.min(5, Math.max(-5, Math.min(x + box, Math.max(x - box, 3))));
            return { trial, merit: (trial - 3) ** 2, failed: false };
          },
        }),
      },
      PARAMETERS,
    );
    const result = minimise(-10);
    assert.equal(result.status, "converged");
    assert.ok(Math.abs(result.x - 3) < 1e-4, `x=${result.x}`);
    assert.ok(result.evaluation.objective < 1e-8);
  });

  test("returns failed immediately when the convex subproblem reports failure", () => {
    const minimise = prepareHumanSequentialConvexMinimise<
      number,
      IAutoMovieMotionHumanSequentialConvex.IEvaluation
    >(
      {
        closest: (x: number): number => x,
        evaluate: (x: number) => ({ objective: x * x, violation: 0, greatest: 0 }),
        convexify: (x: number) => ({
          solve: () => ({ trial: x, merit: x * x, failed: true }),
        }),
      },
      PARAMETERS,
    );
    const result = minimise(2);
    assert.equal(result.status, "failed");
    assert.equal(result.x, 2);
  });

  test("increases merit coefficient and reports penaltyIterationLimit when constraints remain violated", () => {
    const minimise = prepareHumanSequentialConvexMinimise<
      number,
      IAutoMovieMotionHumanSequentialConvex.IEvaluation
    >(
      {
        closest: (x: number): number => x,
        evaluate: () => ({ objective: 0, violation: 1, greatest: 1 }),
        convexify: (x: number, _e, coeff: number) => ({
          solve: () => ({ trial: x, merit: coeff, failed: false }),
        }),
      },
      { ...PARAMETERS, maxMeritCoeffIncreases: 3, meritErrorCoeff: 2, meritCoeffIncreaseRatio: 5 },
    );
    const result = minimise(0);
    assert.equal(result.status, "penaltyIterationLimit");
    // Coefficient starts at 2 and multiplies by 5 three times => 250.
    assert.ok(Math.abs(result.coefficient - 250) < 1e-12);
  });
});
