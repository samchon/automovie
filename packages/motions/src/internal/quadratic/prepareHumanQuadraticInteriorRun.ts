import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import type { IHumanQuadraticInteriorRunResult } from "./IHumanQuadraticInteriorRunResult";
import type { IHumanQuadraticInteriorRunScope } from "./IHumanQuadraticInteriorRunScope";
import type { IHumanQuadraticInteriorSessionPoint } from "./IHumanQuadraticInteriorSessionPoint";
import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";
import { factorHumanQuadraticBand } from "./factorHumanQuadraticBand";
import { prepareHumanQuadraticCurvature } from "./prepareHumanQuadraticCurvature";
import { prepareHumanQuadraticInteriorRows } from "./prepareHumanQuadraticInteriorRows";
import { prepareHumanQuadraticInteriorSessionSave } from "./prepareHumanQuadraticInteriorSessionSave";
import { prepareHumanQuadraticInteriorSessionUnscaled } from "./prepareHumanQuadraticInteriorSessionUnscaled";

/**
 * One interior-point solve from an iterate, cold or warm
 * (`prepareHumanQuadraticInterior`): Mehrotra's predictor and corrector on the
 * reduced system until the residuals meet `ACCURACY` and hold through one
 * further Newton step.
 *
 * Per-solve iterate, step, reciprocal, and banded-factor buffers are borrowed
 * from a re-entrancy-guarded scratch workspace (with fresh allocation on
 * nested entry) and overwritten completely before read, so predictor-corrector
 * solves perform zero TypedArray allocations in the hot path while never
 * aliasing returned snapshots.
 *
 * The reader takes the iterate and returns the end state, whether it met
 * `ACCURACY`, and the point it met it at.
 */
export function prepareHumanQuadraticInteriorRun(
  scope: Pick<IHumanQuadraticInteriorRunScope, ScopeKey>,
): (start: IPoint) => IRun {
  const { s, live, soft, free, bound, pairs, fixed }: Pick<
    IHumanQuadraticInteriorRunScope,
    ScopeKey
  > = scope;
  const { n, m, band, p: scaledP }: IHumanQuadraticBandScaled = s;
  const ends: number = live.length;
  const curvature: ReturnType<typeof prepareHumanQuadraticCurvature> =
    prepareHumanQuadraticCurvature(s);
  const save: ReturnType<typeof prepareHumanQuadraticInteriorSessionSave> =
    prepareHumanQuadraticInteriorSessionSave(s);
  const unscaled: ReturnType<
    typeof prepareHumanQuadraticInteriorSessionUnscaled
  > = prepareHumanQuadraticInteriorSessionUnscaled(s);

  const fixedVars: Int32Array = fixed.variables;
  const fixedRows: Int32Array = fixed.rows;
  const fixedCoeffs: Float64Array = fixed.coefficients;
  const fixedCount: number = fixedVars.length;

  let mayHaveNegativeZero: boolean = false;
  for (let i: number = 0; i < n; ++i) {
    const row: Float64Array = scaledP[i]!;
    const len: number = band + 1 < n - i ? band + 1 : n - i;
    for (let j: number = 1; j < len; ++j)
      if (Object.is(row[j], -0)) {
        mayHaveNegativeZero = true;
        break;
      }
    if (mayHaveNegativeZero) break;
  }

  // Compact active index lists in strictly increasing order to skip dead ends.
  let liveCount: number = 0;
  let boundCount: number = 0;
  for (let j: number = 0; j < ends; ++j) {
    if (live[j] === 0) continue;
    ++liveCount;
    if (free[j] === 0) ++boundCount;
  }
  const liveIndices: Int32Array = new Int32Array(liveCount);
  const boundIndices: Int32Array = new Int32Array(boundCount);
  let li: number = 0;
  let bi: number = 0;
  for (let j: number = 0; j < ends; ++j) {
    if (live[j] === 0) continue;
    liveIndices[li++] = j;
    if (free[j] === 0) boundIndices[bi++] = j;
  }
  let liveRowCount: number = 0;
  for (let r: number = 0; r < m; ++r)
    if (live[2 * r] === 1 || live[2 * r + 1] === 1) ++liveRowCount;
  const liveRows: Int32Array = new Int32Array(liveRowCount);
  let ri: number = 0;
  for (let r: number = 0; r < m; ++r)
    if (live[2 * r] === 1 || live[2 * r + 1] === 1) liveRows[ri++] = r;

  const addRows: ReturnType<typeof prepareHumanQuadraticInteriorRows> =
    prepareHumanQuadraticInteriorRows(s, liveRows);

  const forwardLen: number =
    n <= band
      ? (n * (n - 1)) / 2
      : (band * (band + 1)) / 2 + band * (n - band - 1);
  let bandEntries: number = 0;
  for (let i: number = 0; i < n; ++i)
    bandEntries += band + 1 < n - i ? band + 1 : n - i;
  const plan: IInteriorPlan = {
    s,
    live,
    soft,
    free,
    bound,
    pairs,
    fixedVars,
    fixedRows,
    fixedCoeffs,
    fixedCount,
    liveIndices,
    liveCount,
    boundIndices,
    boundCount,
    liveRows,
    liveRowCount,
    mayHaveNegativeZero,
    forwardLen,
    bandEntries,
    curvature,
    addRows,
    save,
    unscaled,
  };

  return (start: IPoint): IRun => runInteriorSolve(plan, start);
}

function substituteBand(
  n: number,
  band: number,
  kRows: Float64Array[],
  forward: Float64Array,
  forwardStartsInt: Int32Array,
  rhs: Float64Array,
  dx: Float64Array,
): void {
  if (band === 0) {
    for (let i: number = 0; i < n; ++i) {
      const diagonal: number = kRows[i]![0]!;
      dx[i] = rhs[i]! / diagonal / diagonal;
    }
    return;
  }
  for (let i: number = 0; i < n; ++i) {
    let v: number = rhs[i]!;
    const fStart: number = forwardStartsInt[i]!;
    const length: number = forwardStartsInt[i + 1]! - fStart;
    const first: number = i - length;
    for (let j: number = 0; j < length; ++j)
      v -= forward[fStart + j]! * dx[first + j]!;
    dx[i] = v / kRows[i]![0]!;
  }
  for (let i: number = n - 1; i >= 0; --i) {
    const row: Float64Array = kRows[i]!;
    let v: number = dx[i]!;
    const rowLen: number = row.length;
    for (let offset: number = 1; offset < rowLen; ++offset)
      v -= row[offset]! * dx[i + offset]!;
    dx[i] = v / row[0]!;
  }
}

function solvePredictorStep(plan: IInteriorPlan, ws: IInteriorScratch): void {
  const {
    s,
    live,
    soft,
    free,
    fixedVars,
    fixedCount,
    liveRows,
    liveRowCount,
  }: IInteriorPlan = plan;
  const { n, band, start: rowStart, cols, vals, singleton }: IHumanQuadraticBandScaled = s;
  const {
    t,
    e,
    primal,
    excess,
    stiff,
    dual,
    rho,
    rhs,
    dx,
    dLambda,
    dT,
    dE,
    dNu,
    tOverL,
    eOverNu,
    kRows,
    forward,
    forwardStartsInt,
  }: IInteriorScratch = ws;

  for (let i: number = 0; i < n; ++i) rhs[i] = -dual[i]!;
  for (let rIdx: number = 0; rIdx < liveRowCount; ++rIdx) {
    const r: number = liveRows[rIdx]!;
    let push: number = 0;
    const j0: number = 2 * r;
    if (live[j0] === 1) {
      let at: number = -primal[j0]!;
      if (free[j0] === 0) {
        at += t[j0]!;
        if (soft[j0] === 1) at -= e[j0]! + eOverNu[j0]! * excess[j0]!;
      }
      rho[j0] = at;
      push += stiff[j0]! * at;
    }
    const j1: number = j0 + 1;
    if (live[j1] === 1) {
      let at: number = -primal[j1]!;
      if (free[j1] === 0) {
        at += t[j1]!;
        if (soft[j1] === 1) at -= e[j1]! + eOverNu[j1]! * excess[j1]!;
      }
      rho[j1] = at;
      push -= stiff[j1]! * at;
    }
    if (push === 0) continue;
    const single: number = singleton[r]!;
    if (single >= 0) {
      const col: number = cols[single]!;
      rhs[col] = rhs[col]! + vals[single]! * push;
    } else {
      const end: number = rowStart[r + 1]!;
      for (let a: number = rowStart[r]!; a < end; ++a) {
        const col: number = cols[a]!;
        rhs[col] = rhs[col]! + vals[a]! * push;
      }
    }
  }
  for (let f: number = 0; f < fixedCount; ++f) rhs[fixedVars[f]!] = 0;
  substituteBand(n, band, kRows, forward, forwardStartsInt, rhs, dx);

  // Fuse live A * dx dot product with predictor step recovery in one pass.
  for (let rIdx: number = 0; rIdx < liveRowCount; ++rIdx) {
    const r: number = liveRows[rIdx]!;
    const single: number = singleton[r]!;
    let sum: number;
    if (single >= 0) {
      sum = vals[single]! * dx[cols[single]!]!;
    } else {
      sum = 0;
      const end: number = rowStart[r + 1]!;
      for (let a: number = rowStart[r]!; a < end; ++a)
        sum += vals[a]! * dx[cols[a]!]!;
    }
    const j0: number = 2 * r;
    if (live[j0] === 1) {
      const dl: number = stiff[j0]! * (sum - rho[j0]!);
      dLambda[j0] = dl;
      if (free[j0] === 0) {
        dT[j0] = -t[j0]! - tOverL[j0]! * dl;
        if (soft[j0] === 1) {
          const dnu: number = excess[j0]! - dl;
          dNu[j0] = dnu;
          dE[j0] = -e[j0]! - eOverNu[j0]! * dnu;
        }
      }
    }
    const j1: number = j0 + 1;
    if (live[j1] === 1) {
      const dl: number = stiff[j1]! * (-sum - rho[j1]!);
      dLambda[j1] = dl;
      if (free[j1] === 0) {
        dT[j1] = -t[j1]! - tOverL[j1]! * dl;
        if (soft[j1] === 1) {
          const dnu: number = excess[j1]! - dl;
          dNu[j1] = dnu;
          dE[j1] = -e[j1]! - eOverNu[j1]! * dnu;
        }
      }
    }
  }
}

function solveCorrectorStep(
  plan: IInteriorPlan,
  ws: IInteriorScratch,
  target: number,
): void {
  const {
    s,
    live,
    soft,
    free,
    fixedVars,
    fixedCount,
    liveRows,
    liveRowCount,
  }: IInteriorPlan = plan;
  const { n, band, start: rowStart, cols, vals, singleton }: IHumanQuadraticBandScaled = s;
  const {
    t,
    e,
    primal,
    excess,
    stiff,
    dual,
    rho,
    rhs,
    dx,
    dLambda,
    dT,
    dE,
    dNu,
    secondT,
    secondE,
    invL,
    lt,
    invNu,
    ne,
    kRows,
    forward,
    forwardStartsInt,
  }: IInteriorScratch = ws;

  for (let i: number = 0; i < n; ++i) rhs[i] = -dual[i]!;
  for (let rIdx: number = 0; rIdx < liveRowCount; ++rIdx) {
    const r: number = liveRows[rIdx]!;
    let push: number = 0;
    const j0: number = 2 * r;
    if (live[j0] === 1) {
      let at: number = -primal[j0]!;
      if (free[j0] === 0) {
        at += (lt[j0]! - target + secondT[j0]!) * invL[j0]!;
        if (soft[j0] === 1)
          at -=
            (ne[j0]! - target + secondE[j0]! + e[j0]! * excess[j0]!) *
            invNu[j0]!;
      }
      rho[j0] = at;
      push += stiff[j0]! * at;
    }
    const j1: number = j0 + 1;
    if (live[j1] === 1) {
      let at: number = -primal[j1]!;
      if (free[j1] === 0) {
        at += (lt[j1]! - target + secondT[j1]!) * invL[j1]!;
        if (soft[j1] === 1)
          at -=
            (ne[j1]! - target + secondE[j1]! + e[j1]! * excess[j1]!) *
            invNu[j1]!;
      }
      rho[j1] = at;
      push -= stiff[j1]! * at;
    }
    if (push === 0) continue;
    const single: number = singleton[r]!;
    if (single >= 0) {
      const col: number = cols[single]!;
      rhs[col] = rhs[col]! + vals[single]! * push;
    } else {
      const end: number = rowStart[r + 1]!;
      for (let a: number = rowStart[r]!; a < end; ++a) {
        const col: number = cols[a]!;
        rhs[col] = rhs[col]! + vals[a]! * push;
      }
    }
  }
  for (let f: number = 0; f < fixedCount; ++f) rhs[fixedVars[f]!] = 0;
  substituteBand(n, band, kRows, forward, forwardStartsInt, rhs, dx);

  // Fuse live A * dx dot product with corrector step recovery in one pass.
  for (let rIdx: number = 0; rIdx < liveRowCount; ++rIdx) {
    const r: number = liveRows[rIdx]!;
    const single: number = singleton[r]!;
    let sum: number;
    if (single >= 0) {
      sum = vals[single]! * dx[cols[single]!]!;
    } else {
      sum = 0;
      const end: number = rowStart[r + 1]!;
      for (let a: number = rowStart[r]!; a < end; ++a)
        sum += vals[a]! * dx[cols[a]!]!;
    }
    const j0: number = 2 * r;
    if (live[j0] === 1) {
      const dl: number = stiff[j0]! * (sum - rho[j0]!);
      dLambda[j0] = dl;
      if (free[j0] === 0) {
        const rc: number = lt[j0]! - target + secondT[j0]!;
        dT[j0] = (-rc - t[j0]! * dl) * invL[j0]!;
        if (soft[j0] === 1) {
          const rs: number = ne[j0]! - target + secondE[j0]!;
          const dnu: number = excess[j0]! - dl;
          dNu[j0] = dnu;
          dE[j0] = (-rs - e[j0]! * dnu) * invNu[j0]!;
        }
      }
    }
    const j1: number = j0 + 1;
    if (live[j1] === 1) {
      const dl: number = stiff[j1]! * (-sum - rho[j1]!);
      dLambda[j1] = dl;
      if (free[j1] === 0) {
        const rc: number = lt[j1]! - target + secondT[j1]!;
        dT[j1] = (-rc - t[j1]! * dl) * invL[j1]!;
        if (soft[j1] === 1) {
          const rs: number = ne[j1]! - target + secondE[j1]!;
          const dnu: number = excess[j1]! - dl;
          dNu[j1] = dnu;
          dE[j1] = (-rs - e[j1]! * dnu) * invNu[j1]!;
        }
      }
    }
  }
}

function computeLongestStep(
  boundIndices: Int32Array,
  boundCount: number,
  soft: Uint8Array,
  t: Float64Array,
  lambda: Float64Array,
  e: Float64Array,
  nu: Float64Array,
  dT: Float64Array,
  dLambda: Float64Array,
  dE: Float64Array,
  dNu: Float64Array,
): number {
  let step: number = Infinity;
  for (let idx: number = 0; idx < boundCount; ++idx) {
    const j: number = boundIndices[idx]!;
    const dtj: number = dT[j]!;
    if (dtj < 0) {
      const cand: number = -t[j]! / dtj;
      if (cand < step) step = cand;
    }
    const dlj: number = dLambda[j]!;
    if (dlj < 0) {
      const cand: number = -lambda[j]! / dlj;
      if (cand < step) step = cand;
    }
    if (soft[j] === 0) continue;
    const dej: number = dE[j]!;
    if (dej < 0) {
      const cand: number = -e[j]! / dej;
      if (cand < step) step = cand;
    }
    const dnj: number = dNu[j]!;
    if (dnj < 0) {
      const cand: number = -nu[j]! / dnj;
      if (cand < step) step = cand;
    }
  }
  return step;
}

function runInteriorSolve(plan: IInteriorPlan, start: IPoint): IRun {
  const {
    s,
    live,
    soft,
    free,
    bound,
    pairs,
    fixedVars,
    fixedRows,
    fixedCoeffs,
    fixedCount,
    liveIndices,
    liveCount,
    boundIndices,
    boundCount,
    mayHaveNegativeZero,
    forwardLen,
    bandEntries,
    curvature,
    addRows,
    save,
    unscaled,
  }: IInteriorPlan = plan;
  const {
    n,
    m,
    band,
    p: scaledP,
    qNorm,
    start: rowStart,
    cols,
    vals,
    singleton,
    weight,
    q,
  }: IHumanQuadraticBandScaled = s;
  const ends: number = live.length;
  const invEqual: number = 1 / EQUAL;
  const dependentTol: number = (band + 1) * Number.EPSILON;

  const borrowed: boolean = !interiorScratchBusy;
  if (borrowed) interiorScratchBusy = true;
  const ws: IInteriorScratch = borrowed
    ? ensureInteriorScratch(
        interiorScratch,
        n,
        m,
        ends,
        band,
        forwardLen,
        bandEntries,
      )
    : createInteriorScratch(n, m, ends, band, forwardLen, bandEntries);

  try {
    const {
      x,
      t,
      lambda,
      e,
      nu,
      primal,
      excess,
      stiff,
      value,
      dual,
      pulled,
      dx,
      dLambda,
      dT,
      dE,
      dNu,
      secondT,
      secondE,
      invL,
      tOverL,
      lt,
      invNu,
      eOverNu,
      ne,
      systemBacking,
      kRows,
      forward,
      forwardStart,
      forwardStartsInt,
      initial,
      offsets,
      terms,
    }: IInteriorScratch = ws;

    x.set(start.x);
    t.set(start.t);
    lambda.set(start.lambda);
    e.set(start.e);
    nu.set(start.nu);
    // Dead ends are not written in the residual loop, yet `addRows` sums
    // `stiff[2r] + stiff[2r + 1]`. Zeroing `0..ends` prevents any residue.
    stiff.fill(0, 0, ends);

    // Overwrite packed forward offsets and refresh upper-band row views when
    // dimensions changed (entries are overwritten from `scaledP` every step).
    const tri: number = (band * (band + 1)) / 2;
    for (let i: number = 0; i <= n; ++i) {
      const sVal: number =
        i <= band ? (i * (i - 1)) / 2 : tri + band * (i - band - 1);
      forwardStart[i] = sVal;
      forwardStartsInt[i] = sVal;
    }
    if (ws.kN !== n || ws.kBand !== band) {
      let backingCursor: number = 0;
      for (let i: number = 0; i < n; ++i) {
        const rowLen: number = band + 1 < n - i ? band + 1 : n - i;
        kRows[i] = systemBacking.subarray(
          backingCursor,
          backingCursor + rowLen,
        );
        backingCursor += rowLen;
      }
      ws.kN = n;
      ws.kBand = band;
    }
    const factorMatrices: IHumanQuadraticWorkspaceFactor = ws.factorMatrices;
    factorMatrices.n = n;
    factorMatrices.band = band;
    factorMatrices.system = kRows;
    factorMatrices.forward = forward;
    factorMatrices.forwardStart = forwardStart;
    factorMatrices.mayHaveNegativeZero = mayHaveNegativeZero;
    factorMatrices.initial = initial;
    factorMatrices.offsets = offsets;
    factorMatrices.terms = terms;

    let fair: IAutoMovieMotionHumanQuadraticProgram.IState | undefined;
    let kept: IRun | undefined;
    let moved: number = Infinity;
    let held: number = 0;

    // The residuals are read once more after the last iteration's step, so
    // the iterate returned is the last one, tested as every other is.
    for (let it: number = 0; it <= ITERATIONS; ++it) {
      curvature(x, dual);
      let curved: number = 0;
      for (let i: number = 0; i < n; ++i) {
        const d: number = dual[i]!;
        curved = Math.max(curved, Math.abs(d));
        dual[i] = d + q[i]!;
      }
      pulled.fill(0, 0, n);
      let gap: number = 0;
      let missed: number = 0;
      let weighed: number = 0;
      let reached: number = 0;

      // Fuse A * x row products with residual evaluation and A^T * lambda scatter.
      for (let r: number = 0; r < m; ++r) {
        const single: number = singleton[r]!;
        let vr: number;
        if (single >= 0) {
          vr = vals[single]! * x[cols[single]!]!;
        } else {
          vr = 0;
          const end: number = rowStart[r + 1]!;
          for (let a: number = rowStart[r]!; a < end; ++a)
            vr += vals[a]! * x[cols[a]!]!;
        }
        value[r] = vr;
        reached = Math.max(reached, Math.abs(vr));
        const j0: number = 2 * r;
        const j1: number = j0 + 1;
        const l0: number = live[j0]!;
        const l1: number = live[j1]!;
        if (l0 === 0 && l1 === 0) continue;
        let multiplier: number = 0;
        if (l0 === 1) {
          const lj: number = lambda[j0]!;
          multiplier += lj;
          if (free[j0] === 1) {
            const pVal: number = vr - bound[j0]!;
            primal[j0] = pVal;
            missed = Math.max(missed, Math.abs(pVal));
            stiff[j0] = invEqual;
          } else {
            const tj: number = t[j0]!;
            const ej: number = e[j0]!;
            const pVal: number = vr - ej + tj - bound[j0]!;
            primal[j0] = pVal;
            missed = Math.max(missed, Math.abs(pVal));
            const ltj: number = lj * tj;
            lt[j0] = ltj;
            gap += ltj;
            const invLj: number = 1 / lj;
            invL[j0] = invLj;
            const tl: number = tj * invLj;
            tOverL[j0] = tl;
            if (soft[j0] === 1) {
              const wr: number = weight[r]!;
              const nuj: number = nu[j0]!;
              const ex: number = wr - lj - nuj;
              excess[j0] = ex;
              weighed = Math.max(
                weighed,
                Math.abs(ex) / Math.max(1, wr + lj + nuj),
              );
              const nej: number = nuj * ej;
              ne[j0] = nej;
              gap += nej;
              const invNuj: number = 1 / nuj;
              invNu[j0] = invNuj;
              const en: number = ej * invNuj;
              eOverNu[j0] = en;
              stiff[j0] = 1 / (tl + en);
            } else {
              stiff[j0] = 1 / tl;
            }
          }
        }
        if (l1 === 1) {
          const lj: number = lambda[j1]!;
          multiplier -= lj;
          if (free[j1] === 1) {
            const pVal: number = -vr - bound[j1]!;
            primal[j1] = pVal;
            missed = Math.max(missed, Math.abs(pVal));
            stiff[j1] = invEqual;
          } else {
            const tj: number = t[j1]!;
            const ej: number = e[j1]!;
            const pVal: number = -vr - ej + tj - bound[j1]!;
            primal[j1] = pVal;
            missed = Math.max(missed, Math.abs(pVal));
            const ltj: number = lj * tj;
            lt[j1] = ltj;
            gap += ltj;
            const invLj: number = 1 / lj;
            invL[j1] = invLj;
            const tl: number = tj * invLj;
            tOverL[j1] = tl;
            if (soft[j1] === 1) {
              const wr: number = weight[r]!;
              const nuj: number = nu[j1]!;
              const ex: number = wr - lj - nuj;
              excess[j1] = ex;
              weighed = Math.max(
                weighed,
                Math.abs(ex) / Math.max(1, wr + lj + nuj),
              );
              const nej: number = nuj * ej;
              ne[j1] = nej;
              gap += nej;
              const invNuj: number = 1 / nuj;
              invNu[j1] = invNuj;
              const en: number = ej * invNuj;
              eOverNu[j1] = en;
              stiff[j1] = 1 / (tl + en);
            } else {
              stiff[j1] = 1 / tl;
            }
          }
        }
        if (multiplier === 0) continue;
        if (single >= 0) {
          const col: number = cols[single]!;
          pulled[col] = pulled[col]! + vals[single]! * multiplier;
        } else {
          const end: number = rowStart[r + 1]!;
          for (let a: number = rowStart[r]!; a < end; ++a) {
            const col: number = cols[a]!;
            pulled[col] = pulled[col]! + vals[a]! * multiplier;
          }
        }
      }

      // A fixed variable's row draws what cancels the rest of its
      // stationarity, its multiplier read from that pull, which joins the
      // others in the scale stationarity is read against.
      for (let f: number = 0; f < fixedCount; ++f) {
        const i: number = fixedVars[f]!;
        const pull: number = -(dual[i]! + pulled[i]!);
        lambda[2 * fixedRows[f]!] = pull / fixedCoeffs[f]!;
        pulled[i] = pulled[i]! + pull;
      }
      let stationary: number = 0;
      let drawn: number = 0;
      for (let i: number = 0; i < n; ++i) {
        const pVal: number = pulled[i]!;
        drawn = Math.max(drawn, Math.abs(pVal));
        const di: number = dual[i]! + pVal;
        dual[i] = di;
        stationary = Math.max(stationary, Math.abs(di));
      }
      const mu: number = pairs === 0 ? 0 : gap / pairs;

      const readable: boolean =
        stationary < Infinity &&
        missed < Infinity &&
        weighed < Infinity &&
        mu < Infinity;
      if (!readable) return kept ?? { state: undefined, converged: false };
      const stationaryScale: number = Math.max(1, curved, drawn, qNorm);
      const reachedScale: number = Math.max(1, reached);
      if (
        stationary <= ACCURACY * stationaryScale &&
        missed <= ACCURACY * reachedScale &&
        weighed <= ACCURACY &&
        mu <= ACCURACY
      ) {
        const tSave: Float64Array =
          t.length === ends ? t : t.subarray(0, ends);
        kept = {
          state: unscaled(x, value, lambda),
          converged: true,
          point: save(x, tSave, lambda, e, nu),
        };
        if (moved <= ACCURACY || ++held >= 2) return kept;
      } else held = 0;

      if (
        kept === undefined &&
        stationary <= ACCEPTED * stationaryScale &&
        missed <= ACCEPTED * reachedScale &&
        weighed <= ACCEPTED &&
        mu <= ACCEPTED
      )
        fair = unscaled(x, value, lambda);
      if (it === ITERATIONS) break;

      // Refill the band consumed in place by the preceding factorization
      // (LAPACK 6ec7f2bc, DPBTF2 and DPBTRS).
      for (let i: number = 0; i < n; ++i) {
        const dst: Float64Array = kRows[i]!;
        const src: Float64Array = scaledP[i]!;
        if (src.length === dst.length) dst.set(src);
        else {
          const len: number = dst.length;
          for (let j: number = 0; j < len; ++j) dst[j] = src[j]!;
        }
        dst[0] = dst[0]! + REGULAR;
      }
      addRows(kRows, stiff);
      for (let f: number = 0; f < fixedCount; ++f) {
        const i: number = fixedVars[f]!;
        const row: Float64Array = kRows[i]!;
        row.fill(0);
        row[0] = 1;
        const jStart: number = i > band ? i - band : 0;
        for (let j: number = jStart; j < i; ++j) kRows[j]![i - j] = 0;
      }
      factorHumanQuadraticBand(factorMatrices, dependentTol);

      // The predictor, and the centring its longest step asks for.
      solvePredictorStep(plan, ws);
      if (pairs !== 0 && mu > 0) {
        const rawAffine: number = computeLongestStep(
          boundIndices,
          boundCount,
          soft,
          t,
          lambda,
          e,
          nu,
          dT,
          dLambda,
          dE,
          dNu,
        );
        const affine: number = rawAffine < 1 ? rawAffine : 1;
        let left: number = 0;
        for (let idx: number = 0; idx < boundCount; ++idx) {
          const j: number = boundIndices[idx]!;
          const dl: number = dLambda[j]!;
          const dt: number = dT[j]!;
          left += (lambda[j]! + affine * dl) * (t[j]! + affine * dt);
          secondT[j] = dl * dt;
          if (soft[j] === 0) continue;
          const dn: number = dNu[j]!;
          const de: number = dE[j]!;
          left += (nu[j]! + affine * dn) * (e[j]! + affine * de);
          secondE[j] = dn * de;
        }
        const ratio: number = left / pairs / mu;
        const centring: number = ratio * ratio * ratio;
        solveCorrectorStep(plan, ws, centring * mu);
      }

      // One step for every variable, short of the boundary.
      const rawStep: number =
        BOUNDARY *
        computeLongestStep(
          boundIndices,
          boundCount,
          soft,
          t,
          lambda,
          e,
          nu,
          dT,
          dLambda,
          dE,
          dNu,
        );
      const length: number = rawStep < 1 ? rawStep : 1;
      if (length <= LEAST) return kept ?? { state: fair, converged: false };
      let far: number = 0;
      let size: number = 1;
      for (let i: number = 0; i < n; ++i) {
        const stepX: number = dx[i]!;
        const nextX: number = x[i]! + length * stepX;
        x[i] = nextX;
        far = Math.max(far, Math.abs(stepX));
        size = Math.max(size, Math.abs(nextX));
      }
      moved = (length * far) / size;
      // An end that is not live takes no step.
      for (let idx: number = 0; idx < liveCount; ++idx) {
        const j: number = liveIndices[idx]!;
        lambda[j] = lambda[j]! + length * dLambda[j]!;
        if (free[j] === 1) continue;
        t[j] = t[j]! + length * dT[j]!;
        if (soft[j] === 0) continue;
        e[j] = e[j]! + length * dE[j]!;
        nu[j] = nu[j]! + length * dNu[j]!;
      }
    }
    return kept ?? { state: fair, converged: false };
  } finally {
    if (borrowed) interiorScratchBusy = false;
  }
}

interface IInteriorPlan {
  s: IHumanQuadraticBandScaled;
  live: Uint8Array;
  soft: Uint8Array;
  free: Uint8Array;
  bound: Float64Array;
  pairs: number;
  fixedVars: Int32Array;
  fixedRows: Int32Array;
  fixedCoeffs: Float64Array;
  fixedCount: number;
  liveIndices: Int32Array;
  liveCount: number;
  boundIndices: Int32Array;
  boundCount: number;
  liveRows: Int32Array;
  liveRowCount: number;
  mayHaveNegativeZero: boolean;
  forwardLen: number;
  bandEntries: number;
  curvature: ReturnType<typeof prepareHumanQuadraticCurvature>;
  addRows: ReturnType<typeof prepareHumanQuadraticInteriorRows>;
  save: ReturnType<typeof prepareHumanQuadraticInteriorSessionSave>;
  unscaled: ReturnType<typeof prepareHumanQuadraticInteriorSessionUnscaled>;
}

interface IInteriorScratch {
  x: Float64Array;
  t: Float64Array;
  lambda: Float64Array;
  e: Float64Array;
  nu: Float64Array;
  primal: Float64Array;
  excess: Float64Array;
  stiff: Float64Array;
  value: Float64Array;
  dual: Float64Array;
  pulled: Float64Array;
  rho: Float64Array;
  rhs: Float64Array;
  dx: Float64Array;
  dLambda: Float64Array;
  dT: Float64Array;
  dE: Float64Array;
  dNu: Float64Array;
  secondT: Float64Array;
  secondE: Float64Array;
  invL: Float64Array;
  tOverL: Float64Array;
  lt: Float64Array;
  invNu: Float64Array;
  eOverNu: Float64Array;
  ne: Float64Array;
  systemBacking: Float64Array;
  kRows: Float64Array[];
  kN: number;
  kBand: number;
  forward: Float64Array;
  forwardStart: Float64Array;
  forwardStartsInt: Int32Array;
  initial: Float64Array;
  offsets: Int32Array;
  terms: Float64Array;
  factorMatrices: IHumanQuadraticWorkspaceFactor;
}

function createInteriorScratch(
  n: number,
  m: number,
  ends: number,
  band: number,
  forwardLen: number,
  bandEntries: number,
): IInteriorScratch {
  const kRows: Float64Array[] = new Array<Float64Array>(n);
  const forward: Float64Array = new Float64Array(forwardLen);
  const forwardStart: Float64Array = new Float64Array(n + 1);
  const initial: Float64Array = new Float64Array(n);
  const offsets: Int32Array = new Int32Array(band);
  const terms: Float64Array = new Float64Array(band);
  return {
    x: new Float64Array(n),
    t: new Float64Array(ends),
    lambda: new Float64Array(ends),
    e: new Float64Array(ends),
    nu: new Float64Array(ends),
    primal: new Float64Array(ends),
    excess: new Float64Array(ends),
    stiff: new Float64Array(ends),
    value: new Float64Array(m),
    dual: new Float64Array(n),
    pulled: new Float64Array(n),
    rho: new Float64Array(ends),
    rhs: new Float64Array(n),
    dx: new Float64Array(n),
    dLambda: new Float64Array(ends),
    dT: new Float64Array(ends),
    dE: new Float64Array(ends),
    dNu: new Float64Array(ends),
    secondT: new Float64Array(ends),
    secondE: new Float64Array(ends),
    invL: new Float64Array(ends),
    tOverL: new Float64Array(ends),
    lt: new Float64Array(ends),
    invNu: new Float64Array(ends),
    eOverNu: new Float64Array(ends),
    ne: new Float64Array(ends),
    systemBacking: new Float64Array(bandEntries),
    kRows,
    kN: -1,
    kBand: -1,
    forward,
    forwardStart,
    forwardStartsInt: new Int32Array(n + 1),
    initial,
    offsets,
    terms,
    factorMatrices: {
      n,
      band,
      system: kRows,
      forward,
      forwardStart,
      mayHaveNegativeZero: false,
      initial,
      offsets,
      terms,
    },
  };
}

function ensureInteriorScratch(
  ws: IInteriorScratch,
  n: number,
  m: number,
  ends: number,
  band: number,
  forwardLen: number,
  bandEntries: number,
): IInteriorScratch {
  if (ws.x.length < n) {
    ws.x = new Float64Array(n);
    ws.dual = new Float64Array(n);
    ws.pulled = new Float64Array(n);
    ws.rhs = new Float64Array(n);
    ws.dx = new Float64Array(n);
    ws.initial = new Float64Array(n);
    ws.forwardStart = new Float64Array(n + 1);
    ws.forwardStartsInt = new Int32Array(n + 1);
  }
  if (ws.kRows.length < n) {
    ws.kRows = new Array<Float64Array>(n);
    ws.kN = -1;
  }
  if (ws.value.length < m) ws.value = new Float64Array(m);
  if (ws.t.length < ends) {
    ws.t = new Float64Array(ends);
    ws.lambda = new Float64Array(ends);
    ws.e = new Float64Array(ends);
    ws.nu = new Float64Array(ends);
    ws.primal = new Float64Array(ends);
    ws.excess = new Float64Array(ends);
    ws.stiff = new Float64Array(ends);
    ws.rho = new Float64Array(ends);
    ws.dLambda = new Float64Array(ends);
    ws.dT = new Float64Array(ends);
    ws.dE = new Float64Array(ends);
    ws.dNu = new Float64Array(ends);
    ws.secondT = new Float64Array(ends);
    ws.secondE = new Float64Array(ends);
    ws.invL = new Float64Array(ends);
    ws.tOverL = new Float64Array(ends);
    ws.lt = new Float64Array(ends);
    ws.invNu = new Float64Array(ends);
    ws.eOverNu = new Float64Array(ends);
    ws.ne = new Float64Array(ends);
  }
  if (ws.systemBacking.length < bandEntries) {
    ws.systemBacking = new Float64Array(bandEntries);
    ws.kN = -1;
  }
  if (ws.forward.length < forwardLen) ws.forward = new Float64Array(forwardLen);
  if (ws.offsets.length < band) {
    ws.offsets = new Int32Array(band);
    ws.terms = new Float64Array(band);
  }
  return ws;
}

const interiorScratch: IInteriorScratch = createInteriorScratch(
  0,
  0,
  0,
  0,
  0,
  0,
);
let interiorScratchBusy: boolean = false;

/**
 * Iterations at most, a guard behind the residual test: ECOS's documented
 * default `max_iters` of 100 (Domahidi, Chu and Boyd 2013, "ECOS: An SOCP
 * solver for embedded systems", ECC; the solver's settings), an interior-point
 * method of the same predictor-corrector kind, whose iteration count does not
 * grow with the conditioning that slows a first-order method; a solve that
 * needs more is treated as failed and left to OSQP.
 */
const ITERATIONS: number = 100;

/**
 * The share of the longest positive step taken, so no slack or multiplier
 * reaches zero: this solver's value, provisional and unsourced, the customary
 * fraction to the boundary.
 */
const BOUNDARY: number = 0.995;

/**
 * A step length at or below which the iteration has stalled and the solve
 * fails: this solver's value, provisional and unsourced.
 */
const LEAST: number = 1e-10;

/**
 * The reduced matrix's added diagonal, in the equilibrated units where the
 * curvature's and the rows' entries are of order one: this solver's value,
 * provisional and unsourced, the square root of a double's rounding short of an
 * order, so it shifts no step by more than the factor's own accuracy.
 */
const REGULAR: number = 1e-9;

/**
 * An equality row's dual regularisation, in the equilibrated units: this
 * solver's value, provisional and unsourced, small enough that an iteration
 * leaves a millionth of its multiplier's step in the row's residual and large
 * enough that the step's cancellation `a.Delta x + r`, of a double's rounding,
 * moves the multiplier by no more than 1e-10.
 */
const EQUAL: number = 1e-6;

/**
 * The residuals' relative accuracy the solve aims at, on the equilibrated data:
 * this solver's value, provisional and unsourced, the square root of a double's
 * rounding, which a Newton iteration on a quadratic program reaches once its
 * active ends are found.
 */
const ACCURACY: number = 1e-8;

/**
 * The residuals' relative accuracy accepted from a solve that ends short of
 * `ACCURACY`: a thousandth of the OSQP solve's relative tolerance
 * (`HumanQuadraticProgram.TOLERANCE`), this solver's value, provisional, so an
 * accepted answer is never looser than the fallback's own.
 */
const ACCEPTED: number = 1e-6;

/**
 * What a run reads of its program.
 */
type ScopeKey = "s" | "live" | "soft" | "free" | "bound" | "pairs" | "fixed";

/**
 * An iterate supplied to a solve run.
 */
interface IPoint {
  x: Float64Array;
  t: Float64Array;
  lambda: Float64Array;
  e: Float64Array;
  nu: Float64Array;
}

/**
 * A run's end, and the point it met `ACCURACY` at.
 */
interface IRun extends IHumanQuadraticInteriorRunResult {
  point?: IHumanQuadraticInteriorSessionPoint;
}
