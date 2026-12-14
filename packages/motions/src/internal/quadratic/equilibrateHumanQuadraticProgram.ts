import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import type { IHumanQuadraticPreparationPrepared } from "./IHumanQuadraticPreparationPrepared";
import type { IHumanQuadraticPreparationScaling } from "./IHumanQuadraticPreparationScaling";
import type { admitHumanQuadraticProgram } from "./admitHumanQuadraticProgram";
import { isSameHumanQuadraticEquilibration } from "./isSameHumanQuadraticEquilibration";
import { prepareHumanQuadraticFactorOrder } from "./prepareHumanQuadraticFactorOrder";

/**
 * Compress exact zeros and equilibrate the program by modified Ruiz passes.
 *
 * It runs the ten passes, or, given an earlier program's variable and cost
 * scales (`fixed`), applies them and one Ruiz row step in one pass. `dr` is
 * row-sized scratch, left holding the last row step. `previous` shares the
 * raw data and topology the admission proved equal. Refuses noninvertible
 * scaling.
 */
export function equilibrateHumanQuadraticProgram(
  problem: IAutoMovieMotionHumanQuadraticProgram.IProblem,
  admitted: ReturnType<typeof admitHumanQuadraticProgram>,
  dr: Float64Array,
  previous?: IHumanQuadraticPreparationPrepared,
  fixed?: IHumanQuadraticPreparationScaling,
): IHumanQuadraticPreparationPrepared {
  const { n, band, rows }: IAutoMovieMotionHumanQuadraticProgram.IProblem =
    problem;
  const m: number = rows.length;
  const start: Int32Array = admitted.topology
    ? previous!.core.start
    : new Int32Array(m + 1);
  const cols: Int32Array = admitted.topology
    ? previous!.core.cols
    : new Int32Array(admitted.entries);
  const ordered: Uint8Array = admitted.topology
    ? previous!.core.ordered
    : new Uint8Array(m).fill(1);
  const singleton: Int32Array = admitted.topology
    ? previous!.core.singleton
    : new Int32Array(m).fill(-1);
  const original: Float64Array = admitted.rows
    ? previous!.vals
    : new Float64Array(admitted.entries);
  if (!admitted.rows) {
    let at: number = 0;
    if (!admitted.topology) {
      for (let r: number = 0; r < m; ++r) {
        const row: IAutoMovieMotionHumanQuadraticProgram.IRow = rows[r]!;
        const rIdx: readonly number[] = row.index;
        const rCoef: readonly number[] = row.coef;
        const rLen: number = rIdx.length;
        start[r] = at;
        let previousColumn: number = -1;
        for (let a: number = 0; a < rLen; ++a) {
          const coef: number = rCoef[a]!;
          if (coef === 0) continue;
          const index: number = rIdx[a]!;
          if (index < previousColumn) ordered[r] = 0;
          previousColumn = index;
          cols[at] = index;
          original[at++] = coef;
        }
        if (at === start[r]! + 1) singleton[r] = start[r]!;
      }
      start[m] = at;
    } else {
      for (let r: number = 0; r < m; ++r) {
        const rCoef: readonly number[] = rows[r]!.coef;
        const rLen: number = rCoef.length;
        for (let a: number = 0; a < rLen; ++a) {
          const coef: number = rCoef[a]!;
          if (coef !== 0) original[at++] = coef;
        }
      }
    }
  }
  const factorOrder: IHumanQuadraticBandScaled["factorOrder"] = admitted.topology
    ? previous!.core.factorOrder
    : prepareHumanQuadraticFactorOrder(start, cols, ordered);
  const transpose: IHumanQuadraticBandScaled["transpose"] = admitted.topology
    ? previous!.core.transpose
    : undefined;
  let originalP: Float64Array[];
  if (admitted.curvature) {
    originalP = previous!.p;
  } else {
    originalP = new Array<Float64Array>(n);
    const srcP: readonly Float64Array[] = problem.p;
    for (let i: number = 0; i < n; ++i) originalP[i] = srcP[i]!.slice();
  }
  const originalQ: Float64Array = admitted.linear
    ? previous!.q
    : problem.q.slice();
  let p: Float64Array[] = new Array<Float64Array>(n);
  const bandPlusOne: number = band + 1;
  for (let i: number = 0; i < n; ++i) {
    const rem: number = n - i;
    const len: number = bandPlusOne < rem ? bandPlusOne : rem;
    p[i] = originalP[i]!.slice(0, len);
  }
  let diagonal: boolean = admitted.curvature ? previous!.core.diagonal : true;
  let pPattern: IHumanQuadraticBandScaled["pPattern"] = admitted.curvature
    ? previous!.core.pPattern
    : undefined;

  // Finite positive Ruiz multipliers preserve every original signed zero;
  // retain all originally nonzero positions even when scaling underflows.
  if (!admitted.curvature) {
    let sparse: boolean = false;
    let positions: number = n;
    for (let i: number = 0; i < n; ++i) {
      const row: Float64Array = p[i]!;
      const len: number = row.length;
      for (let j: number = 1; j < len; ++j)
        if (row[j] === 0) sparse = true;
        else {
          diagonal = false;
          ++positions;
        }
    }
    if (!diagonal && sparse) {
      const pStart: Float64Array = new Float64Array(n + 1);
      const pOffsets: Float64Array = new Float64Array(positions);
      let cursor: number = 0;
      for (let i: number = 0; i < n; ++i) {
        const row: Float64Array = p[i]!;
        const len: number = row.length;
        pStart[i] = cursor;
        pOffsets[cursor++] = 0;
        for (let j: number = 1; j < len; ++j)
          if (row[j] !== 0) pOffsets[cursor++] = j;
      }
      pStart[n] = cursor;
      pPattern = { start: pStart, offsets: pOffsets };
    }
  }
  const q: Float64Array = originalQ.slice();
  let vals: Float64Array = original.slice();
  const d: Float64Array = new Float64Array(n).fill(1);
  const e: Float64Array = new Float64Array(m).fill(1);
  let c: number = 1;

  // Proposal-7 re-entrancy-guarded overwritten scratch buffers (never enter a
  // numeric core; overwritten completely before reading on every call).
  const borrowScratch: boolean = !equilibrateScratchBusy;
  if (borrowScratch) {
    equilibrateScratchBusy = true;
    if (equilibrateDxScratch.length < n) {
      equilibrateDxScratch = new Float64Array(n);
      equilibrateCurvatureScratch = new Float64Array(n);
    }
  }
  const dx: Float64Array = borrowScratch
    ? equilibrateDxScratch
    : new Float64Array(n);
  const curvature: Float64Array = borrowScratch
    ? equilibrateCurvatureScratch
    : new Float64Array(n);

  try {
    // Scales an earlier program of the same variables found: P, q and A in
    // one pass on them, and each row by one Ruiz row step on the scaled
    // columns, the step every pass of the loop below takes.
    if (fixed !== undefined) {
      c = fixed.c;
      const fd: Float64Array = fixed.d;
      if (diagonal) {
        for (let i: number = 0; i < n; ++i) {
          const fdi: number = fd[i]!;
          d[i] = fdi;
          const row: Float64Array = p[i]!;
          row[0] = row[0]! * fdi * fdi * c;
          q[i] = q[i]! * fdi * c;
        }
      } else if (pPattern !== undefined) {
        const pStart: Float64Array = pPattern.start;
        const pOffsets: Float64Array = pPattern.offsets;
        for (let i: number = 0; i < n; ++i) {
          const fdi: number = fd[i]!;
          d[i] = fdi;
          const row: Float64Array = p[i]!;
          const end: number = pStart[i + 1]!;
          for (let a: number = pStart[i]!; a < end; ++a) {
            const j: number = pOffsets[a]!;
            row[j] = row[j]! * fdi * fd[i + j]! * c;
          }
          q[i] = q[i]! * fdi * c;
        }
      } else {
        for (let i: number = 0; i < n; ++i) {
          const fdi: number = fd[i]!;
          d[i] = fdi;
          const row: Float64Array = p[i]!;
          const len: number = row.length;
          for (let j: number = 0; j < len; ++j)
            row[j] = row[j]! * fdi * fd[i + j]! * c;
          q[i] = q[i]! * fdi * c;
        }
      }
      for (let r: number = 0; r < m; ++r) {
        const single: number = singleton[r]!;
        if (single >= 0) {
          const colScale: number = d[cols[single]!]!;
          const norm: number = Math.abs(vals[single]! * colScale);
          const scale: number = inverseScale(norm);
          dr[r] = scale;
          e[r] = scale;
          vals[single] = vals[single]! * scale * colScale;
        } else {
          const begin: number = start[r]!;
          const end: number = start[r + 1]!;
          let norm: number = 0;
          for (let a: number = begin; a < end; ++a)
            norm = Math.max(norm, Math.abs(vals[a]! * d[cols[a]!]!));
          const scale: number = inverseScale(norm);
          dr[r] = scale;
          e[r] = scale;
          for (let a: number = begin; a < end; ++a)
            vals[a] = vals[a]! * scale * d[cols[a]!]!;
        }
      }
    } else {
      // The first Ruiz pass reads the original curvature column norms.
      if (diagonal) {
        for (let i: number = 0; i < n; ++i)
          curvature[i] = Math.abs(p[i]![0]!);
      } else if (pPattern !== undefined) {
        curvature.fill(0, 0, n);
        const pStart: Float64Array = pPattern.start;
        const pOffsets: Float64Array = pPattern.offsets;
        for (let i: number = 0; i < n; ++i) {
          const row: Float64Array = p[i]!;
          let ci: number = Math.max(curvature[i]!, Math.abs(row[0]!));
          const end: number = pStart[i + 1]!;
          for (let a: number = pStart[i]! + 1; a < end; ++a) {
            const j: number = pOffsets[a]!;
            const v: number = Math.abs(row[j]!);
            ci = Math.max(ci, v);
            const col: number = i + j;
            curvature[col] = Math.max(curvature[col]!, v);
          }
          curvature[i] = ci;
        }
      } else {
        curvature.fill(0, 0, n);
        for (let i: number = 0; i < n; ++i) {
          const row: Float64Array = p[i]!;
          let ci: number = Math.max(curvature[i]!, Math.abs(row[0]!));
          const len: number = row.length;
          for (let j: number = 1; j < len; ++j) {
            const v: number = Math.abs(row[j]!);
            ci = Math.max(ci, v);
            const col: number = i + j;
            curvature[col] = Math.max(curvature[col]!, v);
          }
          curvature[i] = ci;
        }
      }

      const pStart: Float64Array | undefined = pPattern?.start;
      const pOffsets: Float64Array | undefined = pPattern?.offsets;

      for (let pass: number = 0; pass < SCALING; ++pass) {
        for (let i: number = 0; i < n; ++i) dx[i] = curvature[i]!;
        for (let r: number = 0; r < m; ++r) {
          const single: number = singleton[r]!;
          if (single >= 0) {
            const v: number = Math.abs(vals[single]!);
            const col: number = cols[single]!;
            dx[col] = Math.max(dx[col]!, v);
            dr[r] = inverseScale(v);
          } else {
            let rowMax: number = 0;
            const end: number = start[r + 1]!;
            for (let a: number = start[r]!; a < end; ++a) {
              const v: number = Math.abs(vals[a]!);
              rowMax = Math.max(rowMax, v);
              const col: number = cols[a]!;
              dx[col] = Math.max(dx[col]!, v);
            }
            dr[r] = inverseScale(rowMax);
          }
        }
        for (let i: number = 0; i < n; ++i) dx[i] = inverseScale(dx[i]!);

        // The cost reads these transformed entries; reduce them at their producer.
        let linear: number = 0;
        if (diagonal) {
          for (let i: number = 0; i < n; ++i) {
            const row: Float64Array = p[i]!;
            const scale: number = dx[i]!;
            const value: number = row[0]! * scale * scale;
            row[0] = value;
            curvature[i] = Math.abs(value);
            const qi: number = q[i]! * scale;
            q[i] = qi;
            d[i] = d[i]! * scale;
            linear = Math.max(linear, Math.abs(qi));
          }
        } else if (pPattern !== undefined) {
          curvature.fill(0, 0, n);
          for (let i: number = 0; i < n; ++i) {
            const row: Float64Array = p[i]!;
            const scale: number = dx[i]!;
            const value: number = row[0]! * scale * scale;
            row[0] = value;
            let ci: number = Math.max(curvature[i]!, Math.abs(value));
            const end: number = pStart![i + 1]!;
            for (let a: number = pStart![i]! + 1; a < end; ++a) {
              const j: number = pOffsets![a]!;
              const col: number = i + j;
              const coefficient: number = row[j]! * scale * dx[col]!;
              row[j] = coefficient;
              const magnitude: number = Math.abs(coefficient);
              ci = Math.max(ci, magnitude);
              curvature[col] = Math.max(curvature[col]!, magnitude);
            }
            curvature[i] = ci;
            const qi: number = q[i]! * scale;
            q[i] = qi;
            d[i] = d[i]! * scale;
            linear = Math.max(linear, Math.abs(qi));
          }
        } else {
          curvature.fill(0, 0, n);
          for (let i: number = 0; i < n; ++i) {
            const row: Float64Array = p[i]!;
            const scale: number = dx[i]!;
            const value: number = row[0]! * scale * scale;
            row[0] = value;
            let ci: number = Math.max(curvature[i]!, Math.abs(value));
            const len: number = row.length;
            for (let j: number = 1; j < len; ++j) {
              const col: number = i + j;
              const coefficient: number = row[j]! * scale * dx[col]!;
              row[j] = coefficient;
              const magnitude: number = Math.abs(coefficient);
              ci = Math.max(ci, magnitude);
              curvature[col] = Math.max(curvature[col]!, magnitude);
            }
            curvature[i] = ci;
            const qi: number = q[i]! * scale;
            q[i] = qi;
            d[i] = d[i]! * scale;
            linear = Math.max(linear, Math.abs(qi));
          }
        }
        for (let r: number = 0; r < m; ++r) {
          const scale: number = dr[r]!;
          const single: number = singleton[r]!;
          if (single >= 0) {
            vals[single] = vals[single]! * scale * dx[cols[single]!]!;
          } else {
            const end: number = start[r + 1]!;
            if (scale === 1) {
              for (let a: number = start[r]!; a < end; ++a)
                vals[a] = vals[a]! * dx[cols[a]!]!;
            } else {
              for (let a: number = start[r]!; a < end; ++a)
                vals[a] = vals[a]! * scale * dx[cols[a]!]!;
            }
          }
          e[r] = e[r]! * scale;
        }

        // Cost equilibration depends on q as well as the scaled curvature.
        let mean: number = 0;
        for (let i: number = 0; i < n; ++i) mean += curvature[i]!;
        mean /= n > 1 ? n : 1;
        const norm: number = Math.max(mean, linear);
        const gamma: number =
          norm < MIN_SCALE ? 1 : 1 / Math.min(norm, MAX_SCALE);
        if (gamma !== 1) {
          if (diagonal) {
            for (let i: number = 0; i < n; ++i) {
              const row: Float64Array = p[i]!;
              row[0] = row[0]! * gamma;
              q[i] = q[i]! * gamma;
            }
          } else if (pPattern !== undefined) {
            for (let i: number = 0; i < n; ++i) {
              const row: Float64Array = p[i]!;
              const end: number = pStart![i + 1]!;
              for (let a: number = pStart![i]!; a < end; ++a) {
                const j: number = pOffsets![a]!;
                row[j] = row[j]! * gamma;
              }
              q[i] = q[i]! * gamma;
            }
          } else {
            for (let i: number = 0; i < n; ++i) {
              const row: Float64Array = p[i]!;
              const len: number = row.length;
              for (let j: number = 0; j < len; ++j) row[j] = row[j]! * gamma;
              q[i] = q[i]! * gamma;
            }
          }
          c *= gamma;
          // Every coefficient in the column gets the same positive multiplier,
          // so scaling its previous maximum gives the exact next maximum.
          if (pass + 1 < SCALING)
            for (let i: number = 0; i < n; ++i)
              curvature[i] = curvature[i]! * gamma;
        }
      }
    }
  } finally {
    if (borrowScratch) equilibrateScratchBusy = false;
  }

  let sameMatrices: boolean = admitted.topology && previous!.core.band === band;
  if (sameMatrices) {
    const prevP: Float64Array[] = previous!.core.p;
    for (let i: number = 0; i < n; ++i) {
      if (!isSameHumanQuadraticEquilibration(p[i]!, prevP[i])) {
        sameMatrices = false;
        break;
      }
    }
    if (
      sameMatrices &&
      !isSameHumanQuadraticEquilibration(vals, previous!.core.vals)
    )
      sameMatrices = false;
  }
  if (c <= 0) throw new RangeError("Quadratic scaling must be invertible");
  for (let r: number = 0; r < m; ++r)
    if (e[r]! <= 0) throw new RangeError("Quadratic scaling must be invertible");
  let qNorm: number = 0;
  let unscaledQNorm: number = 0;
  const unscale: Float64Array = new Float64Array(n);
  for (let i: number = 0; i < n; ++i) {
    const scale: number = d[i]!;
    if (scale <= 0)
      throw new RangeError("Quadratic scaling must be invertible");
    const inverse: number = 1 / (c * scale);
    unscale[i] = inverse;
    const qi: number = q[i]!;
    qNorm = Math.max(qNorm, Math.abs(qi));
    unscaledQNorm = Math.max(unscaledQNorm, Math.abs(qi * inverse));
  }
  if (sameMatrices) {
    p = previous!.core.p;
    vals = previous!.core.vals;
  }
  return {
    p: originalP,
    q: originalQ,
    vals: original,
    ...(fixed === undefined
      ? {}
      : { fixed: { d: fixed.d.slice(), c: fixed.c } }),
    core: {
      n,
      m,
      band,
      p,
      diagonal,
      pPattern,
      q,
      qNorm,
      unscaledQNorm,
      start,
      cols,
      vals,
      ordered,
      singleton,
      factorOrder,
      ...(transpose === undefined ? {} : { transpose }),
      d,
      e,
      c,
      unscale,
    },
  };
}

let equilibrateDxScratch: Float64Array = new Float64Array(0);
let equilibrateCurvatureScratch: Float64Array = new Float64Array(0);
let equilibrateScratchBusy: boolean = false;

/**
 * The reciprocal square root of a bounded Ruiz norm.
 *
 * Norms below `MIN_SCALE` and exactly one both give exactly one, which skips
 * the square root and division for unit rows and columns. Every other norm
 * keeps the min, square root and division order, nonfinite values
 * propagating. Every column and row pass uses it; cost equilibration keeps its
 * own reciprocal norm.
 */
function inverseScale(norm: number): number {
  return norm < MIN_SCALE || norm === 1
    ? 1
    : 1 / Math.sqrt(Math.min(norm, MAX_SCALE));
}

/**
 * Passes of the Ruiz equilibration (OSQP's default).
 */
const SCALING: number = 10;

/**
 * The range a norm is held within before it scales (OSQP's bounds).
 */
const MIN_SCALE: number = 1e-4;
const MAX_SCALE: number = 1e4;
