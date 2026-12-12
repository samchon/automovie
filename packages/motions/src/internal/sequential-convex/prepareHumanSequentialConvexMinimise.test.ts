import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";

import { prepareHumanSequentialConvexMinimise } from "./prepareHumanSequentialConvexMinimise";

import { HUMAN_SEQUENTIAL_CONVEX_DEFAULTS } from "./HUMAN_SEQUENTIAL_CONVEX_DEFAULTS";
import { nclose } from "@automovie/config";
import { assertDeepClose } from "../test/motions/assertDeepClose";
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
  test("reuses the model on rejected trials and accepts the exact improvement threshold", () => {
    // Ceres 70d6efc7, evaluation_callback_test.cc, WithTrustRegionMinimizer
    // counts exact and derivative evaluations separately. For x^4 at one,
    // steps of -4 and -2 fail. The step of -1 gains one against a predicted
    // four, exactly the acceptance threshold. At zero the model is flat.
    const readings: number[] = [];
    const models: number[] = [];
    type Reading = IAutoMovieMotionHumanSequentialConvex.IEvaluation;
    type Model = IAutoMovieMotionHumanSequentialConvex.IModel<number>;
    type Step = IAutoMovieMotionHumanSequentialConvex.IStep<number>;
    type Result = IAutoMovieMotionHumanSequentialConvex.IResult<number, Reading>;
    const minimise: (start: number) => Result = prepareHumanSequentialConvexMinimise<number, Reading>(
      {
        closest: (x: number): number => x,
        evaluate: (x: number): Reading => {
          readings.push(x);
          return { objective: x ** 4, violation: 0, greatest: 0 };
        },
        convexify: (x: number, current: Reading): Model => {
          models.push(x);
          const slope: number = 4 * x ** 3;
          return {
            solve: (box: number): Step => {
              const step: number = -box * Math.sign(slope);
              return {
                trial: x + step,
                merit: current.objective + step * slope,
                failed: false,
              };
            },
          };
        },
      },
      { ...PARAMETERS, trustBoxSize: 4 },
    );
    const result: Result = minimise(1);
    assert.equal(result.status, "converged");
    assert.equal(result.evaluation.objective, 0);
    assert.deepEqual(readings, [1, -3, -1, 0]);
    assert.deepEqual(models, [1, 0]);
  });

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

/**
 * `humanSequentialConvexMinimise`, trajopt's trust-region SQP, on two
 * one-variable problems whose models and merits are hand-computed.
 *
 * Scenarios:
 *
 * 1. `x²` subject to `x ≥ 1` from 3, the model exact (the quadratic itself and the
 *    hinge `10 max(0, 1 − x − d)`): every step's predicted merit improvement is
 *    the actual one, so every step is taken and the box grows by 1.5 from 0.1:
 *    3, 2.9, 2.75, 2.525, 2.1875, 1.68125, then the model's minimum, 1, which
 *    meets the constraint at the first coefficient, 10, converged.
 * 2. `x⁴` from 1 on its first-order model `1 + 4d` in a box of 2: the model
 *    predicts 8 for the step to −1 and the merit improves by 0, a ratio under
 *    0.25, so the box shrinks to 0.2; the step to 0.8 predicts 0.8 and improves
 *    by `1 − 0.8⁴ = 0.5904`, a ratio of 0.738, and is taken. One iteration then
 *    ends the solve at its limit.
 * 3. Starting the exact constrained quadratic at zero with penalty one gives the
 *    unconstrained penalized minimum at `x = 1/2`. TrajOpt's outer penalty loop
 *    multiplies by ten and reaches `x = 1`; a single allowed coefficient leaves
 *    `x = 1/2` and reports the penalty iteration limit.
 * 4. Predicted gains below the absolute or relative convergence threshold
 *    keep the current iterate without an exact read of the discarded trial.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines trust-region acceptance and shrink, outer penalty increase and explicit iteration limits.
 * @evidence contracts/development/testing.md#behavioral-verification Minimizes a constrained quadratic with exact model and a quartic with overoptimistic first-order model, then restricts penalty iterations.
 * @evidence contracts/development/testing.md#independent-expectations Trial arithmetic fixes the rejected ratio zero and accepted improvement 0.5904. A single penalty gives x = 1/2, while increased penalty attains the x = 1 constraint.
 * @see https://escholarship.org/content/qt6km506db/qt6km506db.pdf Schulman et al. 2014, §3, Algorithm 1.
 */
describe("prepareHumanSequentialConvexMinimise trust region", () => {
  /** Twelve rounded updates at the largest state and box magnitude of three. */
  const STEP_ROUNDING: number = 12 * 3 * Number.EPSILON;

  test("follows the hand-computed trust-region steps, ratios and penalty growth", () => {
    type IReading = IAutoMovieMotionHumanSequentialConvex.IEvaluation;
    function clamp(v: number, box: number): number {
      return Math.min(box, Math.max(-box, v));
    }

    // 1. An exact model.
    const visited: number[] = [];
    const constrained: IAutoMovieMotionHumanSequentialConvex.IProblem<
      number,
      IReading
    > = {
      closest: (x: number): number => x,
      evaluate: (x: number): IReading => {
        visited.push(x);
        return {
          objective: x * x,
          violation: Math.max(0, 1 - x),
          greatest: Math.max(0, 1 - x),
        };
      },
      convexify: (
        x: number,
        _: IReading,
        coefficient: number,
      ): IAutoMovieMotionHumanSequentialConvex.IModel<number> => ({
        solve: (
          box: number,
        ): IAutoMovieMotionHumanSequentialConvex.IStep<number> => {
          // The derivative below the hinge is 2x − c. Its zero minimises the
          // merit up to x = 1, where the derivative above the hinge is positive.
          const minimum: number = Math.min(1, coefficient / 2);
          const trial: number = x + clamp(minimum - x, box);
          return {
            trial,
            merit: trial * trial + coefficient * Math.max(0, 1 - trial),
            failed: false,
          };
        },
      }),
    };
    const solved: IAutoMovieMotionHumanSequentialConvex.IResult<
      number,
      IReading
    > = prepareHumanSequentialConvexMinimise(
      constrained,
      HUMAN_SEQUENTIAL_CONVEX_DEFAULTS,
    )(3);
    const path: number[] = [3, 2.9, 2.75, 2.525, 2.1875, 1.68125, 1];
    assert.ok(solved.status === "converged" &&
        solved.coefficient === 10 &&
        nclose(solved.x, 1, STEP_ROUNDING) &&
        path.every((p: number, i: number): boolean =>
          nclose(visited[i]!, p, STEP_ROUNDING),
        ), "an exact model takes every step");

    // 2. A first-order model of x⁴.
    const boxes: number[] = [];
    const quartic: IAutoMovieMotionHumanSequentialConvex.IProblem<
      number,
      IReading
    > = {
      closest: (x: number): number => x,
      evaluate: (x: number): IReading => ({
        objective: x ** 4,
        violation: 0,
        greatest: 0,
      }),
      convexify: (
        x: number,
      ): IAutoMovieMotionHumanSequentialConvex.IModel<number> => ({
        solve: (
          box: number,
        ): IAutoMovieMotionHumanSequentialConvex.IStep<number> => {
          boxes.push(box);
          const d: number = -box * Math.sign(4 * x ** 3);
          return { trial: x + d, merit: x ** 4 + 4 * x ** 3 * d, failed: false };
        },
      }),
    };
    const shrunk: IAutoMovieMotionHumanSequentialConvex.IResult<
      number,
      IReading
    > = prepareHumanSequentialConvexMinimise(quartic, {
      ...HUMAN_SEQUENTIAL_CONVEX_DEFAULTS,
      trustBoxSize: 2,
      maxIter: 1,
    })(1);
    assert.ok(boxes.length === 2 &&
        boxes[0] === 2 &&
        nclose(boxes[1]!, 0.2, STEP_ROUNDING) &&
        nclose(shrunk.x, 0.8, STEP_ROUNDING) &&
        shrunk.status === "scoIterationLimit", "an overpredicting model shrinks its box");

    const starts: IAutoMovieMotionHumanSequentialConvex.IParameters = {
      ...HUMAN_SEQUENTIAL_CONVEX_DEFAULTS,
      meritErrorCoeff: 1,
      trustBoxSize: 1,
    };
    const adjusted = prepareHumanSequentialConvexMinimise(constrained, starts)(0);
    const exhausted = prepareHumanSequentialConvexMinimise(constrained, {
      ...starts,
      maxMeritCoeffIncreases: 1,
    })(0);
    assert.deepStrictEqual([
        adjusted.status,
        adjusted.coefficient,
        adjusted.x,
        adjusted.evaluation.greatest,
      ], ["converged", 10, 1, 0], "the penalty increases until the constraint is satisfied");
    assertDeepClose([exhausted.status, exhausted.x, exhausted.evaluation.greatest], ["penaltyIterationLimit", 1 / 2, 1 / 2], "one allowed coefficient ends at the infeasible penalized minimum");

    for (const merit of [9.9999, 9.99]) {
      const exact: number[] = [];
      const stopped = prepareHumanSequentialConvexMinimise({
        closest: (x: number): number => x,
        evaluate: (x: number): IReading => {
          exact.push(x);
          return { objective: 10, violation: 0, greatest: 0 };
        },
        convexify: () => ({
          solve: () => ({ trial: 1, merit, failed: false }),
        }),
      }, {
        ...HUMAN_SEQUENTIAL_CONVEX_DEFAULTS,
        minApproxImprove: 0.001,
        minApproxImproveFrac: 0.01,
      })(0);
      assert.deepStrictEqual([stopped.status, stopped.x, exact], ["converged", 0, [0]], "model convergence keeps the exact read of the current iterate");
    }
  });
});
