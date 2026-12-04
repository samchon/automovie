import { factorHumanQuadraticBand } from "./factorHumanQuadraticBand";
import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";
import { prepareHumanQuadraticConstraintProductRow } from "./prepareHumanQuadraticConstraintProductRow";
import { prepareHumanQuadraticCurvature } from "./prepareHumanQuadraticCurvature";
import { prepareHumanQuadraticRow } from "./prepareHumanQuadraticRow";
import { prepareHumanQuadraticSubstitute } from "./prepareHumanQuadraticSubstitute";
import { prepareHumanQuadraticSystem } from "./prepareHumanQuadraticSystem";

/*
 * The solution polished on its active set (section 4): the rows held on a bound
 * (a hard row whose value and multiplier say so, a soft row resting on its
 * bound with its multiplier below its weight) as equalities, a soft row past
 * its bound with its multiplier fixed at its weight, every other row free; the
 * KKT system of those rows, regularised by `δ`, solved in its banded reduced
 * form and refined `refine` times toward the system without it.
 * Parameter s: The scaled problem; its intervals are not read.
 * Parameter delta: The regularisation.
 * Parameter refine: The refinement steps.
 * Returns: The reader of the scaled candidate iterates and their products from
 * the current intervals, the scaled row values and the scaled multipliers.
 */
export function prepareHumanQuadraticPolish(
  s: IHumanQuadraticBandScaled,
  delta: number,
  refine: number,
): (
  bounds: Pick<IHumanQuadraticBandScaled, "lo" | "hi" | "weight">,
  z: Float64Array,
  y: Float64Array,
) => IHumanQuadraticPolishResult {
  const { n, m, q }: IHumanQuadraticBandScaled = s;
  const rowWeight: number = 1 / delta;
  const rows: readonly IRow[] = Array.from(
    { length: m },
    (_: unknown, r: number): IRow => ({
      add: prepareHumanQuadraticRow(s, r),
      product: prepareHumanQuadraticConstraintProductRow(s, r),
      ...prepareRow(s, r),
    }),
  );
  const system: ReturnType<typeof prepareHumanQuadraticSystem> =
    prepareHumanQuadraticSystem(s, delta);
  const curvature: ReturnType<typeof prepareHumanQuadraticCurvature> =
    prepareHumanQuadraticCurvature(s);
  return (
    {
      lo,
      hi,
      weight,
    }: Pick<IHumanQuadraticBandScaled, "lo" | "hi" | "weight">,
    z: Float64Array,
    y: Float64Array,
  ): IHumanQuadraticPolishResult => {
    const active: IActive[] = [];
    const fixed: Float64Array = new Float64Array(m);
    for (const [r, row] of rows.entries()) {
      const l: number = lo[r]!;
      const u: number = hi[r]!;
      const w: number = weight[r]!;
      if (w < 0) {
        if (l === u || z[r]! - l < -y[r]!) active.push({ r, row, bound: l });
        else if (u - z[r]! < y[r]!) active.push({ r, row, bound: u });
      } else if (z[r]! > l && z[r]! < u) continue;
      else if (Math.abs(y[r]!) < w && (z[r] === l || z[r] === u))
        active.push({ r, row, bound: z[r]! });
      else fixed[r] = Math.sign(y[r]!) * w;
    }

    // The reduced system P̄ + δI + Σ āᵢ āᵢᵀ / δ over the active rows.
    const matrices: IHumanQuadraticWorkspaceFactor = system();
    for (const { row } of active) row.add(matrices.system, rowWeight);
    const substitute: ReturnType<typeof prepareHumanQuadraticSubstitute> =
      prepareHumanQuadraticSubstitute(factorHumanQuadraticBand(matrices));

    // The right-hand side: -q̄ less the fixed multipliers' rows.
    const rhs: Float64Array = q.map((v: number): number => -v);
    for (const [r, row] of rows.entries())
      if (fixed[r] !== 0) row.subtract(rhs, fixed[r]!);

    // The regularised KKT system [P̄ + δI, Āᵀ; Ā, -δI] [Δx; Δy] = [r₁; r₂],
    // reduced: Δy = (Ā Δx - r₂) / δ. Iterative refinement then runs toward the
    // unregularised system.
    const xs: Float64Array = new Float64Array(n);
    const b: Float64Array = Float64Array.from(rhs);
    for (let pass: number = 0; pass <= refine; ++pass) {
      if (pass > 0) {
        const px: Float64Array = new Float64Array(n);
        curvature(xs, px);
        for (let i: number = 0; i < n; ++i) b[i] = rhs[i]! - px[i]!;
        for (const { r, row } of active) row.subtract(b, fixed[r]!);
      }
      const residuals: number[] = active.map(
        ({ row, bound }: IActive): number =>
          pass === 0 ? bound : bound - row.dot(xs),
      );
      active.forEach(({ row }: IActive, j: number): void => {
        row.push(b, residuals[j]!, delta);
      });
      const dx: Float64Array = substitute(b);
      for (let i: number = 0; i < n; ++i) xs[i] = xs[i]! + dx[i]!;
      active.forEach(({ r, row }: IActive, j: number): void => {
        fixed[r] = fixed[r]! + (row.dot(dx) - residuals[j]!) / delta;
      });
    }
    const zs: Float64Array = new Float64Array(m);
    const ax: Float64Array = new Float64Array(m);
    const aty: Float64Array = new Float64Array(n);
    for (const [r, row] of rows.entries()) {
      const v: number = row.product(xs, fixed[r]!, aty);
      ax[r] = v;
      zs[r] = weight[r]! < 0 ? Math.min(hi[r]!, Math.max(lo[r]!, v)) : v;
    }
    return { x: xs, z: zs, y: fixed, products: { rows: ax, transpose: aty } };
  };
}

/*
 * A row's products with the vectors of one polish.
 * Parameter s: The scaled problem.
 * Parameter r: The row.
 * Returns: The subtraction of a multiplier's row from a right-hand side, the
 * addition of a residual's over a regularisation to one, and the row's product
 * with the variables.
 */
function prepareRow(
  s: IHumanQuadraticBandScaled,
  r: number,
): Pick<IRow, "subtract" | "push" | "dot"> {
  const { cols, vals }: IHumanQuadraticBandScaled = s;
  const single: number = s.singleton[r]!;
  if (single >= 0) {
    const column: number = cols[single]!;
    const coefficient: number = vals[single]!;
    return {
      subtract: (out: Float64Array, multiplier: number): void => {
        out[column] = out[column]! - coefficient * multiplier;
      },
      push: (out: Float64Array, residual: number, delta: number): void => {
        out[column] = out[column]! + (coefficient * residual) / delta;
      },
      dot: (v: Float64Array): number => 0 + coefficient * v[column]!,
    };
  }
  const start: number = s.start[r]!;
  const end: number = s.start[r + 1]!;
  return {
    subtract: (out: Float64Array, multiplier: number): void => {
      for (let a: number = start; a < end; ++a)
        out[cols[a]!] = out[cols[a]!]! - vals[a]! * multiplier;
    },
    push: (out: Float64Array, residual: number, delta: number): void => {
      for (let a: number = start; a < end; ++a)
        out[cols[a]!] = out[cols[a]!]! + (vals[a]! * residual) / delta;
    },
    dot: (v: Float64Array): number => {
      let out: number = 0;
      for (let a: number = start; a < end; ++a) out += vals[a]! * v[cols[a]!]!;
      return out;
    },
  };
}

/*
 * A row of the scaled problem as the polish reads it.
 */
interface IRow {
  add: ReturnType<typeof prepareHumanQuadraticRow>;
  product: ReturnType<typeof prepareHumanQuadraticConstraintProductRow>;
  subtract: (out: Float64Array, multiplier: number) => void;
  push: (out: Float64Array, residual: number, delta: number) => void;
  dot: (v: Float64Array) => number;
}

/*
 * A row held on a bound.
 */
interface IActive {
  r: number;
  row: IRow;
  bound: number;
}

interface IHumanQuadraticPolishResult {
  x: Float64Array;
  z: Float64Array;
  y: Float64Array;
  products: IHumanQuadraticPolishProducts;
}

/*
 * The rows' products with the polished variables and their transpose's with
 * the polished multipliers.
 */
interface IHumanQuadraticPolishProducts {
  rows: Float64Array;
  transpose: Float64Array;
}
