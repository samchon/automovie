import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRecoveryDesignStep } from "./IRecoveryDesignStep";
import type { IRecoveryLeastSquaresFit } from "./IRecoveryLeastSquaresFit";
import type { IRecoveryLeastSquaresProblem } from "./IRecoveryLeastSquaresProblem";
import type { IRecoveryLeastSquaresRules } from "./IRecoveryLeastSquaresRules";
import { RECOVERY_LEAST_SQUARES_RULES } from "./RECOVERY_LEAST_SQUARES_RULES";
import { factorRecoveryDesignStep } from "./factorRecoveryDesignStep";
import { refineRecoveryLeastSquares } from "./refineRecoveryLeastSquares";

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
          { maxLinearEntries: 1000, maxSingularSweeps: 64 },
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
});
