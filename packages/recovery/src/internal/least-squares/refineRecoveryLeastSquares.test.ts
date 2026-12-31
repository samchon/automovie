import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRecoveryDesignStep } from "./IRecoveryDesignStep";
import type { IRecoveryLeastSquaresFit } from "./IRecoveryLeastSquaresFit";
import type { IRecoveryLeastSquaresProblem } from "./IRecoveryLeastSquaresProblem";
import type { IRecoveryLeastSquaresRules } from "./IRecoveryLeastSquaresRules";
import { RECOVERY_LEAST_SQUARES_RULES } from "./RECOVERY_LEAST_SQUARES_RULES";
import { factorRecoveryDesignStep } from "./factorRecoveryDesignStep";
import { refineRecoveryLeastSquares } from "./refineRecoveryLeastSquares";
import { fitPhotoSubject } from "../photo-subject-fit/fitPhotoSubject";
import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";

describe("refineRecoveryLeastSquares", (): void => {
  interface IEvaluation {
    readonly cost: number;
    readonly residuals: readonly number[];
  }
  type Problem = IRecoveryLeastSquaresProblem<number[], IEvaluation, number[], string>;
  function measure(residuals: readonly number[]): IEvaluation {
    return { residuals, cost: residuals.reduce((sum: number, value: number): number => sum + (value * value) / 2, 0) };
  }
  function create(
    residuals: (x: readonly number[]) => number[] | null,
    jacobian: (x: readonly number[]) => number[][],
    poll?: Problem["poll"],
  ): Problem {
    return {
      evaluate: (x: number[]): IEvaluation | null => {
        const values: number[] | null = residuals(x);
        return values === null ? null : measure(values);
      },
      factor: (x: number[], at: IEvaluation): IRecoveryDesignStep =>
        factorRecoveryDesignStep(
          { rows: jacobian(x), right: at.residuals.map((value: number): number => -value) },
          1e-12,
          { maxSingularSweeps: 64 },
        ),
      move: (x: number[], step: number[]): number[] => x.map((value: number, at: number): number => value + step[at]!),
      ...(poll === undefined ? {} : { poll }),
    };
  }
  function run(
    problem: Problem,
    start: number[],
    maxIterations: number = 100,
    rules: IRecoveryLeastSquaresRules = RECOVERY_LEAST_SQUARES_RULES,
  ): IRecoveryLeastSquaresFit<number[], IEvaluation, string> {
    return refineRecoveryLeastSquares(start, problem.evaluate(start)!, problem, maxIterations, rules);
  }
  // Rosenbrock (1960) in the least-squares form of Moré, Garbow and Hillstrom.
  const rosenbrock: Problem = create(
    ([x, y]: readonly number[]): number[] => [10 * (y! - x! * x!), 1 - x!],
    ([x]: readonly number[]): number[][] => [[-20 * x!, 10], [-1, 0]],
  );

  test("follows the curved valley of Rosenbrock to its only minimum", (): void => {
    const fit = run(rosenbrock, [-1.2, 1]);
    assert.ok(["gradient", "step", "cost"].includes(fit.termination), fit.termination);
    assert.ok(fit.state.every((value: number): boolean => Math.abs(value - 1) <= 1e-8), `${fit.state}`);
    assert.ok(fit.acceptedSteps >= 1 && fit.acceptedSteps <= fit.iterations);
  });

  test("ends at a minimum that keeps a residual", (): void => {
    // min (x - 1)^2 / 2 + (x - 4)^2 / 2 lies at 5 / 2 with the cost 9 / 4.
    const fit = run(create(([x]: readonly number[]): number[] => [x! - 1, x! - 4], (): number[][] => [[1], [1]]), [100]);
    assert.ok(Math.abs(fit.state[0]! - 2.5) <= 1e-7 && Math.abs(fit.evaluation.cost - 2.25) <= 1e-12);
  });

  test("shortens a trial that leaves the domain of the residuals", (): void => {
    // log x = 0 from 5: the full step 5 - 5 log 5 is negative.
    const fit = run(
      create(([x]: readonly number[]): number[] | null => (x! > 0 ? [Math.log(x!)] : null), ([x]: readonly number[]): number[][] => [[1 / x!]]),
      [5],
    );
    assert.ok(Math.abs(fit.state[0]! - 1) <= 1e-8, `${fit.state[0]}`);
    assert.ok(fit.iterations > fit.acceptedSteps, "a rejected trial");
  });

  test("names an exhausted budget, an exhausted damping and an interruption", (): void => {
    assert.deepEqual(
      [run(rosenbrock, [-1.2, 1], 2)].map((fit) => [fit.termination, fit.iterations]),
      [["iteration-budget", 2]],
    );
    // A gradient of the wrong sign never yields a decrease.
    const wrong: Problem = create(([x]: readonly number[]): number[] => [x!], (): number[][] => [[-1]]);
    assert.equal(run(wrong, [1], 1000, { ...RECOVERY_LEAST_SQUARES_RULES, step: 0 }).termination, "stalled");
    let models: number = 0;
    const polled: Problem = { ...rosenbrock, poll: (stage: "model" | "trial"): string | undefined => (stage === "model" && models++ === 3 ? "stop" : undefined) };
    const stopped = run(polled, [-1.2, 1]);
    assert.deepEqual([stopped.termination, stopped.interruption, stopped.iterations], ["interrupted", "stop", 3]);
  });

  test("Determine when a partial photo loss proves a trial cannot affect the solver", (): void => {
    // 1. Counterexample: naive early-out that assumes defined=true after a high partial cost
    //    changes termination when a later view is undefined right before a short rejected step.
    const tightRules: IRecoveryLeastSquaresRules = {
      ...RECOVERY_LEAST_SQUARES_RULES,
      damping: 1,
      step: 0.4,
      gradient: 0,
      cost: 0,
    };
    const linearFactor = (_x: readonly number[], at: IEvaluation): IRecoveryDesignStep =>
      factorRecoveryDesignStep(
        { rows: [[1], [0]], right: at.residuals.map((v) => -v) },
        1e-12,
        { maxSingularSweeps: 64 },
      );

    // At x=1, residual=[1, 0], cost=0.5. Step at damping=1 is -0.5 (x=0.5).
    // At x=0.5: view 0 has high cost (2.0 > 0.5), view 1 is UNDEFINED (null)!
    // On next iteration damping=2 -> step length = 1/3 <= 0.4 (short step!).
    // Full evaluation sets defined=false -> must NOT stop on "step" at iteration 1!
    // Naive early-out sets defined=true -> wrongly stops on "step" at iteration 1!
    const undefinedLaterResidual = ([x]: readonly number[]): number[] | null => {
      if (Math.abs(x! - 1) < 1e-12) return [1, 0];
      if (x! < 0.75) return null; // view 1 undefined on the first big step!
      return [x!, 0];
    };
    const exactFull = refineRecoveryLeastSquares<number[], IEvaluation, number[]>(
      [1],
      measure([1, 0]),
      {
        evaluate: (x: number[]) => {
          const r = undefinedLaterResidual(x);
          return r === null ? null : measure(r);
        },
        factor: linearFactor,
        move: (x: number[], s: number[]) => [x[0]! + s[0]!],
      },
      10,
      tightRules,
    );
    const naiveEarlyOut = refineRecoveryLeastSquares<number[], IEvaluation, number[]>(
      [1],
      measure([1, 0]),
      {
        evaluate: (x: number[]) => {
          if (Math.abs(x[0]! - 1) < 1e-12) return measure([1, 0]);
          if (x[0]! < 0.75) return measure([10, 0]); // naive abort ignored undefined view 1 -> defined=true!
          return measure([x[0]!, 0]);
        },
        factor: linearFactor,
        move: (x: number[], s: number[]) => [x[0]! + s[0]!],
      },
      10,
      tightRules,
    );
    assert.notEqual(naiveEarlyOut.termination, "cost");
    assert.equal(naiveEarlyOut.iterations, 1, "naive early-out terminates prematurely on short step");
    assert.ok(exactFull.iterations > 1, "true behavior continues past short step after undefined trial");

    // Lazy deferred definedness matches full evaluation identically on BOTH undefined-later and defined-short controls!
    let lazyUndefinedChecks: number = 0;
    const deferredUndefined = refineRecoveryLeastSquares<number[], IEvaluation, number[]>(
      [1],
      measure([1, 0]),
      {
        evaluate: (x: number[]) => {
          const r = undefinedLaterResidual(x);
          return r === null ? null : measure(r);
        },
        evaluateTrial: (x: number[], cannotAccept: (partialCost: number) => boolean) => {
          if (Math.abs(x[0]! - 1) < 1e-12) return measure([1, 0]);
          if (x[0]! < 0.75 && cannotAccept(50)) {
            return {
              rejected: true,
              isDefined: (): boolean => {
                ++lazyUndefinedChecks;
                return false;
              },
            };
          }
          return measure([x[0]!, 0]);
        },
        factor: linearFactor,
        move: (x: number[], s: number[]) => [x[0]! + s[0]!],
      },
      10,
      tightRules,
    );
    assert.deepEqual(
      [deferredUndefined.termination, deferredUndefined.iterations, deferredUndefined.acceptedSteps, deferredUndefined.state],
      [exactFull.termination, exactFull.iterations, exactFull.acceptedSteps, exactFull.state],
    );
    // Short steps occur on iterations 1 (after x=0.5) and 2 (after x=0.6667), resolving deferred definedness both times.
    assert.equal(lazyUndefinedChecks, 2, "deferred definedness resolved exactly on short steps");

    // When rejected trials are NOT followed by a short step, deferred definedness runs 0 times.
    let skippedChecks: number = 0;
    const deferredSkipped = refineRecoveryLeastSquares<number[], IEvaluation, number[]>(
      [1],
      measure([1, 0]),
      {
        evaluate: (x: number[]) => measure([x[0]!, 0]),
        evaluateTrial: (x: number[], cannotAccept: (partialCost: number) => boolean) => {
          if (x[0]! < 0.75 && cannotAccept(50)) {
            return {
              rejected: true,
              isDefined: (): boolean => {
                ++skippedChecks;
                return true;
              },
            };
          }
          return measure([x[0]!, 0]);
        },
        factor: linearFactor,
        move: (x: number[], s: number[]) => [x[0]! + s[0]!],
      },
      10,
      { ...tightRules, step: 0.01 },
    );
    assert.equal(skippedChecks, 0, "deferred definedness skipped when no short step occurs");
    assert.ok(deferredSkipped.acceptedSteps >= 1);

    // 2. Photo-subject-fit consumer at N=8 and 2N=16 views: rejected high-cost trials stop after view 0!
    const savedViews: number[] = [];
    const evalCountsPerRejected: number[] = [];
    for (const viewCount of [8, 16]) {
      let trialViewCalls: number = 0;
      let firstViewCalls: number = 0;
      const model: IPhotoSubjectModel = {
        parameters: [{ path: "x", start: 0, step: 0.1 }],
        evaluate: (values: readonly number[], viewIndex: number) => {
          ++trialViewCalls;
          if (viewIndex === 0) ++firstViewCalls;
          const x: number = values[0]!;
          // Smooth steep barrier past x=0.25 causes initial linear step (~0.4) to overshoot
          // so view 0 alone exceeds current total cost -> rejected trial aborts after view 0!
          const over: number = Math.max(0, x - 0.25);
          const px: number = x + 500 * over * over;
          return {
            landmarks: new Map([
              ["p", [px + viewIndex * 0.01, 0, 0] as const],
            ]),
          };
        },
      };
      const views: IPhotoSubjectView[] = Array.from({ length: viewCount }, (_, v) => ({
        camera: {
          type: "parallel",
          rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1],
          scale: 100,
          offset: [0, 0],
        },
        landmarks: [{ name: "p", pixel: [(0.4 + v * 0.01) * 100, 0], deviationPx: 1 }],
      }));
      const fit = fitPhotoSubject(model, views, { maxIterations: 20 });
      assert.equal(fit.success, true);
      const fittedX: number = fit.value.values[0]!;
      const fittedOver: number = Math.max(0, fittedX - 0.25);
      assert.ok(Math.abs(fittedX + 500 * fittedOver * fittedOver - 0.4) < 1e-4, `fitted x=${fittedX}`);
      const fullWouldBe: number = firstViewCalls * viewCount;
      const skipped: number = fullWouldBe - trialViewCalls;
      assert.ok(skipped >= viewCount - 1, `expected at least one early-aborted trial saving ${viewCount - 1} views, saved ${skipped}`);
      savedViews.push(skipped);
      evalCountsPerRejected.push(trialViewCalls);
    }
    // Strict saving proof: early abort saves (N - 1) views per rejected trial at N=8 and 2N=16.
    assert.ok(savedViews[1]! > savedViews[0]!, `expected larger absolute savings at 2N, got ${savedViews}`);
    assert.ok(evalCountsPerRejected[1]! < 2 * evalCountsPerRejected[0]!, `expected sub-2x growth, got ${evalCountsPerRejected}`);
  });
});
