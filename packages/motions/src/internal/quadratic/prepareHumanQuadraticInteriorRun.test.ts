import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import { humanQuadraticPreparationScaled } from "./humanQuadraticPreparationScaled";
import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import type { IHumanQuadraticInteriorRunFixed } from "./IHumanQuadraticInteriorRunFixed";
import { prepareHumanQuadraticInteriorRun } from "./prepareHumanQuadraticInteriorRun";

function buildScope(problem: IAutoMovieMotionHumanQuadraticProgram.IProblem) {
  const s: IHumanQuadraticBandScaled = humanQuadraticPreparationScaled(problem).scaled;
  const { n, m, start, cols, vals, lo, hi, weight, singleton } = s;
  const fixing: Int32Array = new Int32Array(n).fill(-1);
  for (let r: number = 0; r < m; ++r) {
    const single: number = singleton[r]!;
    if (single < 0 || weight[r]! >= 0 || lo[r] !== hi[r]) continue;
    const i: number = cols[single]!;
    fixing[i] = fixing[i] === -1 ? r : -2;
  }
  let fixedCount: number = 0;
  for (let i: number = 0; i < n; ++i) if (fixing[i]! >= 0) ++fixedCount;
  const fixed: IHumanQuadraticInteriorRunFixed = {
    variables: new Int32Array(fixedCount),
    rows: new Int32Array(fixedCount),
    coefficients: new Float64Array(fixedCount),
    values: new Float64Array(fixedCount),
  };
  let f: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const r: number = fixing[i]!;
    if (r < 0) continue;
    const c: number = vals[singleton[r]!]!;
    fixed.variables[f] = i;
    fixed.rows[f] = r;
    fixed.coefficients[f] = c;
    fixed.values[f++] = hi[r]! / c;
  }
  const ends: number = 2 * m;
  const live: Uint8Array = new Uint8Array(ends);
  const soft: Uint8Array = new Uint8Array(ends);
  const free: Uint8Array = new Uint8Array(ends);
  const bound: Float64Array = new Float64Array(ends);
  let pairs: number = 0;
  for (let r: number = 0; r < m; ++r) {
    const hard: boolean = weight[r]! < 0;
    if (start[r + 1] === start[r]) continue;
    if (!hard && weight[r] === 0) continue;
    if (singleton[r]! >= 0 && fixing[cols[singleton[r]!]!] === r) continue;
    if (hard && lo[r] === hi[r]) {
      live[2 * r] = 1;
      free[2 * r] = 1;
      bound[2 * r] = hi[r]!;
      continue;
    }
    for (let side: number = 0; side < 2; ++side) {
      const b: number = side === 0 ? hi[r]! : -lo[r]!;
      if (b === Infinity) continue;
      const j: number = 2 * r + side;
      live[j] = 1;
      bound[j] = b;
      pairs += 1;
      if (!hard) {
        soft[j] = 1;
        pairs += 1;
      }
    }
  }
  return { s, fixed, live, soft, free, bound, pairs };
}

function makeStart(
  scope: ReturnType<typeof buildScope>,
  xShift: number,
  slackScale: number,
) {
  const { s, fixed, live, soft, free, bound } = scope;
  const x: Float64Array = new Float64Array(s.n).fill(xShift);
  for (let f: number = 0; f < fixed.variables.length; ++f)
    x[fixed.variables[f]!] = fixed.values[f]!;
  const t: Float64Array = new Float64Array(live.length);
  const lambda: Float64Array = new Float64Array(live.length);
  const e: Float64Array = new Float64Array(live.length);
  const nu: Float64Array = new Float64Array(live.length);
  for (let j: number = 0; j < live.length; ++j) {
    if (live[j] === 0 || free[j] === 1) continue;
    t[j] = Math.max(bound[j]!, 1) * slackScale;
    if (soft[j] === 0) lambda[j] = 1 / t[j]!;
    else {
      const w: number = s.weight[j >> 1]!;
      lambda[j] = Math.min(1 / t[j]!, w / 2);
      nu[j] = w - lambda[j]!;
      e[j] = 1 / Math.max(nu[j]!, 1);
    }
  }
  return { x, t, lambda, e, nu };
}

describe("prepareHumanQuadraticInteriorRun", () => {
  test("prepares the column order once across repeated directions and a change of row pattern", () => {
    // Project (2, 2, 2) onto x+y <= 1 and x+z <= 1. Both multipliers
    // are one at (0, 1, 1), where the remaining constraints are slack.
    const scope: ReturnType<typeof buildScope> = buildScope({
      n: 3,
      band: 2,
      p: [Float64Array.of(1, 0, 0), Float64Array.of(1, 0), Float64Array.of(1)],
      q: Float64Array.of(-2, -2, -2),
      rows: [
        { index: [0, 1], coef: [1, 1], l: -Infinity, u: 1 },
        { index: [0, 1], coef: [2, -1], l: -2, u: Infinity },
        { index: [0, 1], coef: [1, 2], l: -3, u: 3, weight: 1 },
        { index: [0, 1], coef: [-1, 1], l: -Infinity, u: 2 },
        { index: [0, 1], coef: [-1, 2], l: -Infinity, u: 3 },
        { index: [0, 1], coef: [2, 1], l: -Infinity, u: 3 },
        { index: [0, 1], coef: [1, -1], l: -Infinity, u: 3 },
        { index: [0, 2], coef: [1, 1], l: -Infinity, u: 1 },
      ],
    });
    let reads: number = 0;
    scope.s.ordered = new Proxy(scope.s.ordered, {
      get(target: Uint8Array, key: string | symbol): unknown {
        ++reads;
        return Reflect.get(target, key);
      },
    });
    const run: ReturnType<typeof prepareHumanQuadraticInteriorRun> =
      prepareHumanQuadraticInteriorRun(scope);
    reads = 0;
    for (const shift of [0, -5]) {
      const result: ReturnType<typeof run> = run(makeStart(scope, shift, 1));
      assert.ok(result.converged && result.state !== undefined);
      // The interior solver's accepted relative residual is 1e-6.
      for (const [i, expected] of [0, 1, 1].entries())
        assert.ok(nclose(result.state.x[i]!, expected, 1e-6));
    }
    assert.equal(reads, 0, "Newton steps must reuse the prepared row order");
  });

  test("solves coupled fixed, equality, hard, soft and unordered rows and isolates preallocated scratch across repeated and diverged runs", () => {
    // 4-variable banded QP exercising:
    // - row 0: fixed singleton equality x0 = 0.5
    // - row 1: unordered multi-column hard upper bound x2 + x1 <= 1.5
    // - row 2: hard equality x1 - x2 = 0 (forces x1 = x2 = 0.75)
    // - row 3: soft lower bound x3 >= 2 with weight 0.5 (x3^2/2 + 0.5*(2 - x3) -> x3 = 0.5)
    // - row 4: dead row (weight 0, skipped by compact liveIndices)
    const problem: IAutoMovieMotionHumanQuadraticProgram.IProblem = {
      n: 4,
      band: 2,
      p: [
        Float64Array.of(2, 0, 0),
        Float64Array.of(1, 0, 0),
        Float64Array.of(1, 0),
        Float64Array.of(1),
      ],
      q: Float64Array.of(0, -2, -2, 0),
      rows: [
        { index: [0], coef: [1], l: 0.5, u: 0.5 },
        { index: [2, 1], coef: [1, 1], l: -Infinity, u: 1.5 },
        { index: [1, 2], coef: [1, -1], l: 0, u: 0 },
        { index: [3], coef: [1], l: 2, u: Infinity, weight: 0.5 },
        { index: [1, 3], coef: [1, 1], l: -1, u: 1, weight: 0 },
      ],
    };

    const scope = buildScope(problem);
    const run = prepareHumanQuadraticInteriorRun(scope);
    const cold = makeStart(scope, 0, 1);

    const first = run(cold);
    assert.equal(first.converged, true);
    assert.ok(first.state !== undefined && first.point !== undefined);
    // Exact analytical KKT solution: x = [0.5, 0.75, 0.75, 0.5].
    const expectedX = [0.5, 0.75, 0.75, 0.5];
    for (let i: number = 0; i < expectedX.length; ++i)
      assert.ok(
        Math.abs(first.state.x[i]! - expectedX[i]!) < 1e-6,
        `x[${i}]=${first.state.x[i]} vs ${expectedX[i]}`,
      );

    // Snapshot first run's returned arrays before running diverged/alternate starts.
    const firstX = first.state.x.slice();
    const firstY = first.state.y.slice();
    const firstPointX = first.point.x.slice();
    const firstPointT = first.point.t.slice();

    // Diverged NaN start must bail cleanly without corrupting preallocated scratch or first's snapshot.
    const poisoned = makeStart(scope, 0, 1);
    poisoned.x[1] = Number.NaN;
    const failed = run(poisoned);
    assert.equal(failed.converged, false);

    // Perturbed start converges to the same minimizer and must not alias first's snapshot.
    const perturbed = run(makeStart(scope, -5, 4));
    assert.equal(perturbed.converged, true);
    assert.ok(perturbed.state !== undefined);
    for (let i: number = 0; i < expectedX.length; ++i)
      assert.ok(Math.abs(perturbed.state.x[i]! - expectedX[i]!) < 1e-6);

    // First run's snapshot arrays remained untouched by subsequent runs.
    for (let i: number = 0; i < firstX.length; ++i)
      assert.ok(Object.is(first.state.x[i], firstX[i]));
    for (let i: number = 0; i < firstY.length; ++i)
      assert.ok(Object.is(first.state.y[i], firstY[i]));
    for (let i: number = 0; i < firstPointX.length; ++i)
      assert.ok(Object.is(first.point.x[i], firstPointX[i]));
    for (let i: number = 0; i < firstPointT.length; ++i)
      assert.ok(Object.is(first.point.t[i], firstPointT[i]));

    // Re-running exact same cold start reproduces bit-exact Object.is results.
    const repeat = run(cold);
    assert.equal(repeat.converged, true);
    assert.ok(repeat.state !== undefined && repeat.point !== undefined);
    for (let i: number = 0; i < firstX.length; ++i)
      assert.ok(Object.is(repeat.state.x[i], firstX[i]), `repeat x[${i}]`);
    for (let i: number = 0; i < firstY.length; ++i)
      assert.ok(Object.is(repeat.state.y[i], firstY[i]), `repeat y[${i}]`);
    for (let i: number = 0; i < firstPointX.length; ++i)
      assert.ok(Object.is(repeat.point.x[i], firstPointX[i]), `repeat point.x[${i}]`);
    for (let i: number = 0; i < firstPointT.length; ++i)
      assert.ok(Object.is(repeat.point.t[i], firstPointT[i]), `repeat point.t[${i}]`);
  });
});
