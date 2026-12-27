import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryChartBoxSolve,
  IAutoMovieRecoveryError,
} from "../contracts";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { settleRecoveryInput } from "../operation-settings/settleRecoveryInput";

/**
 * Minimizes a sparse Gram quadratic within original-coordinate bounds.
 *
 * The objective is `sum_axis(0.5 * x' H x - rhs' x)` on the control box. The
 * caller supplies H as an exactly symmetric sparse positive-semidefinite Gram
 * matrix; the solver checks distinct sparse addresses, reciprocal symmetry and
 * nonnegative diagonals, and certifies neither semidefiniteness nor rank. An
 * exactly zero diagonal requires an exactly zero row and three zero `rhs`
 * entries; that unseen coordinate takes scale one and keeps its initial value.
 *
 * With `D_ii = 1 / sqrt(H_ii)`, `x = D y`, `H_s = D H D` and `b_s = D b`, the
 * scaled problem has the same objective and box in real arithmetic. FISTA
 * projects in y and restarts its momentum on an objective increase. A scaling
 * that fails in binary64 reports the unrepresentable input. Active bounds keep
 * their original endpoints. Termination reads the
 * original infinity norm of `G_L(x) = L * (x - proj(x - gradient / L))`,
 * through an equivalent component formula that avoids cancelling two nearly
 * equal x values. Reported gradients and objectives are binary64 evaluations,
 * not exact KKT, uniqueness, eigenvalue or geometric accuracy certificates.
 *
 * @param input The sparse Hessian rows, `rhs`, the box, the positive safe
 *   integer attempt budget, the finite nonnegative gradient tolerance and the
 *   optional initial values: finite, feasible original normalized coordinates,
 *   three axes per control, copied and never clipped. Without them the solve
 *   starts at projected zero.
 * @returns The best finite feasible iterate with its own gradient metric and
 *   objective, the objective of the initial values, and the projected
 *   proposals counted, rejected momentum attempts included. Each call starts
 *   with fresh momentum, and an exhausted budget is not convergence. An empty
 *   system returns empty. A failed proposal retains the previous best iterate.
 */
export function solveRecoveryChartBox(
  input: IAutoMovieRecoveryChartBoxSolve.IInput,
): IAutoMovieResult<IAutoMovieRecoveryChartBoxSolve.IResult, IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryChartBoxSolve.IResult | null> {
  return settleRecoveryInput(input, ["maxIterations", "gradientTolerance"], solve, {
    // At 0 the solve ends at a gradient of exactly 0 or at its cap.
    gradientTolerance: { least: 0, assumed: 0 },
  });
}

function solve(
  input: IAutoMovieRecoveryChartBoxSolve.IInput,
): IAutoMovieResult<IAutoMovieRecoveryChartBoxSolve.IResult, IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryChartBoxSolve.IResult | null> {
  function refuse(
    path: string,
    value: unknown,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> {
    return refuseRecoveryAdmission(
      path,
      value,
      "A representable and feasible original-coordinate Gram system.",
      reason,
      "Correct the named Gram entry or budget, or place the original problem on a representable scale.",
    );
  }
  const count: number = input.hessian.length,
    width: number = 3 * count;
  if (input.rhs.length !== width)
    return refuse(
      "$input.rhs",
      { rhs: input.rhs.length, expectedRhs: width },
      "Box solve requires three RHS entries for each control",
    );
  for (let axis: number = 0; axis < 3; axis++)
    if (input.lower[axis]! > input.upper[axis]!)
      return refuse(`$input.lower[${axis}]`, { lower: input.lower[axis], upper: input.upper[axis] }, "Box endpoints must be ordered on each axis");
  if (
    input.initialValues !== undefined &&
    (input.initialValues.length !== width ||
      Array.from(input.initialValues).some(
        (value: number, i: number): boolean =>
          value < input.lower[i % 3]! || value > input.upper[i % 3]!,
      ))
  )
    return refuse(
      "$input.initialValues",
      input.initialValues,
      "Initial values require exactly three feasible original coordinates per control",
    );
  const rows: Map<number, number>[] = [];
  for (const [index, entries] of input.hessian.entries()) {
    const row: Map<number, number> = new Map();
    for (const [at, entry] of entries.entries()) {
      if (entry[0] < 0 || entry[0] >= count || row.has(entry[0]))
        return refuse(`$input.hessian[${index}][${at}][0]`, entry[0], "Sparse Gram entries need unique valid addresses");
      row.set(entry[0], entry[1]);
    }
    rows.push(row);
  }
  const scales: Float64Array = new Float64Array(count);
  let minimumPositiveDiagonal: number | null = null,
    maximumDiagonal: number = 0,
    originalLipschitz: number = 0;
  for (let i: number = 0; i < count; i++) {
    const diagonal: number = rows[i]!.get(i) ?? 0;
    if (diagonal < 0)
      return refuse(`$input.hessian[${i}]`, diagonal, "A PSD Gram premise requires nonnegative diagonals");
    if (
      diagonal === 0 &&
      ([...rows[i]!.values()].some((value: number): boolean => value !== 0) ||
        [0, 1, 2].some((k: number): boolean => input.rhs[3 * i + k] !== 0))
    )
      return refuse(
        `$input.hessian[${i}]`,
        input.hessian[i],
        "A zero Gram diagonal must be an unseen exact zero row with zero RHS",
      );
    scales[i] = diagonal > 0 ? 1 / Math.sqrt(diagonal) : 1;
    if (scales[i]! <= 0)
      return refuse(`$input.hessian[${i}]`, diagonal, "Diagonal congruence scale is unrepresentable");
    if (diagonal > 0)
      minimumPositiveDiagonal =
        minimumPositiveDiagonal === null
          ? diagonal
          : Math.min(minimumPositiveDiagonal, diagonal);
    maximumDiagonal = Math.max(maximumDiagonal, diagonal);
    let sum: number = 0;
    for (const [j, value] of rows[i]!) {
      if ((rows[j]!.get(i) ?? 0) !== value)
        return refuse(
          `$input.hessian[${i}]`,
          { column: j, value, reciprocal: rows[j]!.get(i) ?? 0 },
          "Gram reciprocity must be exactly symmetric before scaling",
        );
      sum += Math.abs(value);
    }
    originalLipschitz = Math.max(originalLipschitz, sum);
  }
  const rowStarts: Int32Array = new Int32Array(count + 1);
  let totalEntries: number = 0;
  for (let i: number = 0; i < count; i++) {
    totalEntries += rows[i]!.size;
    rowStarts[i + 1] = totalEntries;
  }
  const rowCols: Int32Array = new Int32Array(totalEntries);
  const rowVals: Float64Array = new Float64Array(totalEntries);
  const scaledVals: Float64Array = new Float64Array(totalEntries);
  let scaledLipschitz: number = 0;
  for (let i: number = 0; i < count; i++) {
    let cursor: number = rowStarts[i]!;
    let sum: number = 0;
    const si: number = scales[i]!;
    for (const [j, value] of rows[i]!) {
      // Reciprocal entries use one order; the larger scale first avoids premature
      // underflow when the two diagonal scales are very different.
      const sj: number = scales[j]!;
      const coefficient: number =
        value * (si >= sj ? si : sj) * (si <= sj ? si : sj);
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      if (
        (value !== 0 && coefficient === 0) ||
        Math.abs(coefficient) === Infinity
      )
        return refuse(`$input.hessian[${i}]`, { column: j, value, coefficient }, "Scaled Gram entry is unrepresentable");
      rowCols[cursor] = j;
      rowVals[cursor] = value;
      scaledVals[cursor] = coefficient;
      sum += Math.abs(coefficient);
      cursor++;
    }
    if (sum > scaledLipschitz) scaledLipschitz = sum;
  }
  const lower0: number = input.lower[0]!;
  const lower1: number = input.lower[1]!;
  const lower2: number = input.lower[2]!;
  const upper0: number = input.upper[0]!;
  const upper1: number = input.upper[1]!;
  const upper2: number = input.upper[2]!;
  const rhsIn: Readonly<Float64Array> | readonly number[] = input.rhs;
  const scaledRhs: Float64Array = new Float64Array(width);
  const lo: Float64Array = new Float64Array(width);
  const hi: Float64Array = new Float64Array(width);
  for (let c: number = 0, o: number = 0; c < count; c++, o += 3) {
    const s: number = scales[c]!;
    const r0: number = rhsIn[o]! * s;
    const r1: number = rhsIn[o + 1]! * s;
    const r2: number = rhsIn[o + 2]! * s;
    scaledRhs[o] = r0;
    scaledRhs[o + 1] = r1;
    scaledRhs[o + 2] = r2;
    const l0: number = lower0 / s;
    const l1: number = lower1 / s;
    const l2: number = lower2 / s;
    const h0: number = upper0 / s;
    const h1: number = upper1 / s;
    const h2: number = upper2 / s;
    lo[o] = l0;
    lo[o + 1] = l1;
    lo[o + 2] = l2;
    hi[o] = h0;
    hi[o + 1] = h1;
    hi[o + 2] = h2;
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (
      Math.abs(r0) === Infinity ||
      Math.abs(r1) === Infinity ||
      Math.abs(r2) === Infinity ||
      Math.abs(l0) === Infinity ||
      Math.abs(l1) === Infinity ||
      Math.abs(l2) === Infinity ||
      Math.abs(h0) === Infinity ||
      Math.abs(h1) === Infinity ||
      Math.abs(h2) === Infinity ||
      (r0 === 0 && rhsIn[o] !== 0) ||
      (r1 === 0 && rhsIn[o + 1] !== 0) ||
      (r2 === 0 && rhsIn[o + 2] !== 0) ||
      (l0 === 0 && lower0 !== 0) ||
      (h0 === 0 && upper0 !== 0) ||
      (l0 === h0 && lower0 !== upper0) ||
      (l1 === 0 && lower1 !== 0) ||
      (h1 === 0 && upper1 !== 0) ||
      (l1 === h1 && lower1 !== upper1) ||
      (l2 === 0 && lower2 !== 0) ||
      (h2 === 0 && upper2 !== 0) ||
      (l2 === h2 && lower2 !== upper2)
    )
      return refuse("$input", { lower: input.lower, upper: input.upper, rhs: input.rhs }, "Scaled RHS or box is unrepresentable");
  }

  // Original qualification never subtracts nearly equal projected coordinates.
  function metric(values: Float64Array, gradient: Float64Array): number {
    let result: number = 0;
    for (let o: number = 0; o < width; o += 3) {
      const g0: number = gradient[o]!;
      if (g0 !== 0) {
        const av0: number = g0 > 0 ? values[o]! - lower0 : upper0 - values[o]!;
        const m0: number = Math.min(Math.abs(g0), originalLipschitz * av0);
        if (m0 > result) result = m0;
      }
      const g1: number = gradient[o + 1]!;
      if (g1 !== 0) {
        const av1: number = g1 > 0
          ? values[o + 1]! - lower1
          : upper1 - values[o + 1]!;
        const m1: number = Math.min(Math.abs(g1), originalLipschitz * av1);
        if (m1 > result) result = m1;
      }
      const g2: number = gradient[o + 2]!;
      if (g2 !== 0) {
        const av2: number = g2 > 0
          ? values[o + 2]! - lower2
          : upper2 - values[o + 2]!;
        const m2: number = Math.min(Math.abs(g2), originalLipschitz * av2);
        if (m2 > result) result = m2;
      }
    }
    return result;
  }
  function evaluate(
    values: Float64Array,
    gradient: Float64Array,
  ): number | IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> {
    let objective: number = 0;
    for (let i: number = 0; i < count; i++) {
      let p0: number = 0;
      let p1: number = 0;
      let p2: number = 0;
      const start: number = rowStarts[i]!;
      const end: number = rowStarts[i + 1]!;
      for (let p: number = start; p < end; p++) {
        const coeff: number = rowVals[p]!;
        const j3: number = 3 * rowCols[p]!;
        p0 += coeff * values[j3]!;
        p1 += coeff * values[j3 + 1]!;
        p2 += coeff * values[j3 + 2]!;
      }
      const at: number = 3 * i;
      const r0: number = rhsIn[at]!;
      const g0: number = p0 - r0;
      gradient[at] = g0;
      objective += values[at]! * (p0 / 2 - r0);
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      if (
        Math.abs(p0) === Infinity ||
        Math.abs(g0) === Infinity ||
        Math.abs(objective) === Infinity
      )
        return refuse(`$input.hessian[${i}]`, { axis: 0, product: p0, gradient: g0, objective }, "Original quadratic evaluation is unrepresentable");

      const r1: number = rhsIn[at + 1]!;
      const g1: number = p1 - r1;
      gradient[at + 1] = g1;
      objective += values[at + 1]! * (p1 / 2 - r1);
      if (
        Math.abs(p1) === Infinity ||
        Math.abs(g1) === Infinity ||
        Math.abs(objective) === Infinity
      )
        return refuse(`$input.hessian[${i}]`, { axis: 1, product: p1, gradient: g1, objective }, "Original quadratic evaluation is unrepresentable");

      const r2: number = rhsIn[at + 2]!;
      const g2: number = p2 - r2;
      gradient[at + 2] = g2;
      objective += values[at + 2]! * (p2 / 2 - r2);
      if (
        Math.abs(p2) === Infinity ||
        Math.abs(g2) === Infinity ||
        Math.abs(objective) === Infinity
      )
        return refuse(`$input.hessian[${i}]`, { axis: 2, product: p2, gradient: g2, objective }, "Original quadratic evaluation is unrepresentable");
    }
    return objective;
  }
  const current: Float64Array = new Float64Array(width);
  if (input.initialValues === undefined) {
    const z0: number = Math.max(lower0, Math.min(upper0, 0));
    const z1: number = Math.max(lower1, Math.min(upper1, 0));
    const z2: number = Math.max(lower2, Math.min(upper2, 0));
    for (let o: number = 0; o < width; o += 3) {
      current[o] = z0;
      current[o + 1] = z1;
      current[o + 2] = z2;
    }
  } else {
    current.set(input.initialValues);
  }
  let y: Float64Array = new Float64Array(width);
  for (let c: number = 0, o: number = 0; c < count; c++, o += 3) {
    const s: number = scales[c]!;
    y[o] = current[o]! / s;
    y[o + 1] = current[o + 1]! / s;
    y[o + 2] = current[o + 2]! / s;
  }
  const search: Float64Array = y.slice();
  const next: Float64Array = new Float64Array(width);
  let nextY: Float64Array = new Float64Array(width);
  let momentum: number = 1;
  const originalGradient: Float64Array = new Float64Array(width),
    scaledGradient: Float64Array = new Float64Array(width);
  const initialObjective: ReturnType<typeof evaluate> = evaluate(
    current,
    originalGradient,
  );
  if (typeof initialObjective !== "number") return initialObjective;
  let objective: number = initialObjective,
    bestObjective: number = objective,
    bestMetric: number = metric(current, originalGradient);
  const best: Float64Array = current.slice();
  let iterations: number = 0,
    restarts: number = 0;
  function result(
    firstObjective: number,
  ): IAutoMovieRecoveryChartBoxSolve.IResult {
    return {
      values: best,
      iterations,
      projectedGradient: bestMetric,
      restarts,
      objective: bestObjective,
      initialObjective: firstObjective,
      minimumPositiveDiagonal,
      maximumDiagonal,
      originalLipschitz,
      scaledLipschitz,
    };
  }
  while (
    iterations < input.maxIterations &&
    bestMetric > input.gradientTolerance &&
    scaledLipschitz > 0
  ) {
    for (let i: number = 0; i < count; i++) {
      let p0: number = 0;
      let p1: number = 0;
      let p2: number = 0;
      const start: number = rowStarts[i]!;
      const end: number = rowStarts[i + 1]!;
      for (let p: number = start; p < end; p++) {
        const coeff: number = scaledVals[p]!;
        const j3: number = 3 * rowCols[p]!;
        p0 += coeff * search[j3]!;
        p1 += coeff * search[j3 + 1]!;
        p2 += coeff * search[j3 + 2]!;
      }
      const at: number = 3 * i;
      scaledGradient[at] = p0 - scaledRhs[at]!;
      scaledGradient[at + 1] = p1 - scaledRhs[at + 1]!;
      scaledGradient[at + 2] = p2 - scaledRhs[at + 2]!;
    }
    for (let c: number = 0, o: number = 0; c < count; c++, o += 3) {
      const s: number = scales[c]!;
      const raw0: number = search[o]! - scaledGradient[o]! / scaledLipschitz;
      // Projection onto an active scaled bound publishes the original endpoint.
      const n0: number =
        raw0 <= lo[o]! ? lower0 : raw0 >= hi[o]! ? upper0 : raw0 * s;
      if (n0 < lower0 || n0 > upper0)
        return {
          ...refuse(
            `$input.hessian[${c}]`,
            { axis: 0, candidate: n0, lower: lower0, upper: upper0 },
            "Scaled proposal cannot represent a feasible original control",
          ),
          value: result(initialObjective),
        };
      next[o] = n0;
      nextY[o] = n0 / s;

      const raw1: number =
        search[o + 1]! - scaledGradient[o + 1]! / scaledLipschitz;
      const n1: number =
        raw1 <= lo[o + 1]! ? lower1 : raw1 >= hi[o + 1]! ? upper1 : raw1 * s;
      if (n1 < lower1 || n1 > upper1)
        return {
          ...refuse(
            `$input.hessian[${c}]`,
            { axis: 1, candidate: n1, lower: lower1, upper: upper1 },
            "Scaled proposal cannot represent a feasible original control",
          ),
          value: result(initialObjective),
        };
      next[o + 1] = n1;
      nextY[o + 1] = n1 / s;

      const raw2: number =
        search[o + 2]! - scaledGradient[o + 2]! / scaledLipschitz;
      const n2: number =
        raw2 <= lo[o + 2]! ? lower2 : raw2 >= hi[o + 2]! ? upper2 : raw2 * s;
      if (n2 < lower2 || n2 > upper2)
        return {
          ...refuse(
            `$input.hessian[${c}]`,
            { axis: 2, candidate: n2, lower: lower2, upper: upper2 },
            "Scaled proposal cannot represent a feasible original control",
          ),
          value: result(initialObjective),
        };
      next[o + 2] = n2;
      nextY[o + 2] = n2 / s;
    }
    const nextObjective: ReturnType<typeof evaluate> = evaluate(
      next,
      originalGradient,
    );
    if (typeof nextObjective !== "number")
      return { ...nextObjective, value: result(initialObjective) };
    const nextMetric: number = metric(next, originalGradient);
    iterations++;
    // Objectives that differ by their own rounding are equal; the gradient decides.
    const rounding: number = Number.EPSILON *
      (Math.abs(nextObjective) +
      Math.abs(bestObjective));
    if (
      nextObjective < bestObjective - rounding ||
      (nextObjective <= bestObjective + rounding && nextMetric < bestMetric)
    ) {
      best.set(next);
      bestObjective = nextObjective;
      bestMetric = nextMetric;
    }
    if (nextObjective > objective && momentum !== 1) {
      search.set(y);
      momentum = 1;
      restarts++;
      continue;
    }
    const nextMomentum: number =
        (1 + Math.sqrt(1 + 4 * momentum * momentum)) / 2,
      beta: number = (momentum - 1) / nextMomentum;
    for (let i: number = 0; i < width; i++) {
      const nv: number = nextY[i]!;
      search[i] = nv + beta * (nv - y[i]!);
    }
    const swap: Float64Array = y;
    y = nextY;
    nextY = swap;
    objective = nextObjective;
    momentum = nextMomentum;
  }
  return { success: true, value: result(initialObjective) };
}
