import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRecoveryAhnSample } from "./IRecoveryAhnSample";
import { solveRecoveryAhnWeight } from "./solveRecoveryAhnWeight";

describe("solveRecoveryAhnWeight", (): void => {
  const makeSamples = (
    weights: readonly number[],
    scale: number,
  ): IRecoveryAhnSample[] =>
    weights.map((idealWeight: number, i: number): IRecoveryAhnSample => {
      const u: number = (i + 1) / (weights.length + 1);
      const om: number = 1 - u;
      const middle: number = 2 * idealWeight * u * om;
      const apex: number = middle / (om * om + middle + u * u);
      return { u, apex, scale, idealWeight };
    });

  const maxResidual = (
    samples: readonly IRecoveryAhnSample[],
    weight: number,
  ): { min: number; max: number } => {
    let min: number = 0;
    let max: number = 0;
    for (const sample of samples) {
      const u: number = sample.u;
      const om: number = 1 - u;
      const middle: number = 2 * weight * u * om;
      const err: number =
        (middle / (om * om + middle + u * u) - sample.apex) * sample.scale;
      if (err < min) min = err;
      if (err > max) max = err;
    }
    return { min, max };
  };

  test("balances minimax radial residuals in far fewer sweeps than 53-bit bisection", (): void => {
    const raw: IRecoveryAhnSample[] = makeSamples(
      [0.62, 0.66, 0.71, 0.76, 0.81, 0.85, 0.88, 0.84, 0.79, 0.73, 0.68, 0.64],
      2.0,
    );
    let sweeps: number = 0;
    const watched: readonly IRecoveryAhnSample[] = new Proxy(raw, {
      get(target: IRecoveryAhnSample[], prop: string | symbol): unknown {
        if (prop === "0") ++sweeps;
        return Reflect.get(target, prop, target);
      },
    });
    const allowance: number = 0.15;
    const solved = solveRecoveryAhnWeight(watched, allowance);
    assert.equal(solved.rejected, false);
    const { min, max } = maxResidual(raw, solved.weight);
    // Minimax equioscillation balanced within allowance / 1024.
    assert.ok(Math.abs(min + max) <= allowance / 1024, `min=${min}, max=${max}`);
    // Old 53-bit floating-point bisection read index 0 ~54 times (1 init + 53 bisections);
    // Illinois-safeguarded secant finishes in <= 12 reads (1 init + <= 11 evaluations).
    assert.ok(sweeps <= 12, `expected <= 12 sweeps, got ${sweeps}`);
  });

  test("rejects infeasible intervals immediately by monotonic lower bound without full search", (): void => {
    // Spread of ideal weights produces minimax error ~0.4 mm, far above allowance 0.001 mm.
    const raw: IRecoveryAhnSample[] = makeSamples(
      [0.2, 0.3, 0.5, 0.8, 1.4, 2.2, 3.0, 2.5, 1.5, 0.7, 0.35, 0.22],
      5.0,
    );
    let sweeps: number = 0;
    const watched: readonly IRecoveryAhnSample[] = new Proxy(raw, {
      get(target: IRecoveryAhnSample[], prop: string | symbol): unknown {
        if (prop === "0") ++sweeps;
        return Reflect.get(target, prop, target);
      },
    });
    const solved = solveRecoveryAhnWeight(watched, 0.001);
    assert.equal(solved.rejected, true);
    assert.ok(solved.boundMm > 0.001, `boundMm=${solved.boundMm}`);
    // Rejects within 5 sweeps instead of running all 53 bisections.
    assert.ok(sweeps <= 5, `expected early reject (<= 5 sweeps), got ${sweeps}`);
  });

  test("solves exact conics with identical ideal weights in zero search iterations", (): void => {
    const raw: IRecoveryAhnSample[] = makeSamples(
      Array.from({ length: 10 }, () => Math.SQRT1_2),
      10.0,
    );
    let sweeps: number = 0;
    const watched: readonly IRecoveryAhnSample[] = new Proxy(raw, {
      get(target: IRecoveryAhnSample[], prop: string | symbol): unknown {
        if (prop === "0") ++sweeps;
        return Reflect.get(target, prop, target);
      },
    });
    const solved = solveRecoveryAhnWeight(watched, 1e-6);
    assert.equal(solved.rejected, false);
    assert.ok(Math.abs(solved.weight - Math.SQRT1_2) <= 1e-14);
    assert.equal(sweeps, 1);
  });
});
