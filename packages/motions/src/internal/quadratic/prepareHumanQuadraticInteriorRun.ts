import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import type { IHumanQuadraticInteriorRunResult } from "./IHumanQuadraticInteriorRunResult";
import type { IHumanQuadraticInteriorRunScope } from "./IHumanQuadraticInteriorRunScope";
import type { IHumanQuadraticInteriorSessionPoint } from "./IHumanQuadraticInteriorSessionPoint";
import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";
import { factorHumanQuadraticBand } from "./factorHumanQuadraticBand";
import { prepareHumanQuadraticCurvature } from "./prepareHumanQuadraticCurvature";
import { prepareHumanQuadraticInteriorSessionSave } from "./prepareHumanQuadraticInteriorSessionSave";
import { prepareHumanQuadraticInteriorSessionUnscaled } from "./prepareHumanQuadraticInteriorSessionUnscaled";
import { prepareHumanQuadraticSubstitute } from "./prepareHumanQuadraticSubstitute";
import { prepareHumanQuadraticSystem } from "./prepareHumanQuadraticSystem";

/**
 * One interior-point solve from an iterate, cold or warm
 * (`prepareHumanQuadraticInterior`): Mehrotra's predictor and corrector on the
 * reduced system until the residuals meet `ACCURACY` and hold through one
 * further Newton step.
 *
 * All per-iteration vector and step buffers are preallocated once in the
 * prepared workspace so predictor-corrector steps perform zero TypedArray
 * allocations during the inner loop.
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
  const {
    n,
    m,
    band,
    qNorm,
    start: rowStart,
    cols,
    vals,
    weight,
    q,
    singleton,
    ordered,
    factorOrder,
  }: IHumanQuadraticBandScaled = s;
  const ends: number = live.length;
  const system: ReturnType<typeof prepareHumanQuadraticSystem> =
    prepareHumanQuadraticSystem(s, REGULAR);
  const curvature: ReturnType<typeof prepareHumanQuadraticCurvature> =
    prepareHumanQuadraticCurvature(s);
  const save: ReturnType<typeof prepareHumanQuadraticInteriorSessionSave> =
    prepareHumanQuadraticInteriorSessionSave(s);
  const unscaled: ReturnType<
    typeof prepareHumanQuadraticInteriorSessionUnscaled
  > = prepareHumanQuadraticInteriorSessionUnscaled(s);

  // Reusable per-solver scratch buffers (never aliased by returned snapshots).
  const x: Float64Array = new Float64Array(n);
  const t: Float64Array = new Float64Array(ends);
  const lambda: Float64Array = new Float64Array(ends);
  const e: Float64Array = new Float64Array(ends);
  const nu: Float64Array = new Float64Array(ends);
  const primal: Float64Array = new Float64Array(ends);
  const excess: Float64Array = new Float64Array(ends);
  const stiff: Float64Array = new Float64Array(ends);
  const value: Float64Array = new Float64Array(m);
  const dual: Float64Array = new Float64Array(n);
  const pulled: Float64Array = new Float64Array(n);
  const rho: Float64Array = new Float64Array(ends);
  const rhs: Float64Array = new Float64Array(n);
  const dx: Float64Array = new Float64Array(n);
  const along: Float64Array = new Float64Array(m);
  const dLambda: Float64Array = new Float64Array(ends);
  const dT: Float64Array = new Float64Array(ends);
  const dE: Float64Array = new Float64Array(ends);
  const dNu: Float64Array = new Float64Array(ends);
  const secondT: Float64Array = new Float64Array(ends);
  const secondE: Float64Array = new Float64Array(ends);

  const fixedVars: Int32Array = fixed.variables;
  const fixedRows: Int32Array = fixed.rows;
  const fixedCoeffs: Float64Array = fixed.coefficients;
  const fixedCount: number = fixedVars.length;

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

  function productsInto(of: Float64Array, out: Float64Array): void {
    for (let r: number = 0; r < m; ++r) {
      let sum: number = 0;
      const end: number = rowStart[r + 1]!;
      for (let a: number = rowStart[r]!; a < end; ++a)
        sum += vals[a]! * of[cols[a]!]!;
      out[r] = sum;
    }
  }

  function addRow(k: Float64Array[], r: number, w: number): void {
    const single: number = singleton[r]!;
    if (single >= 0) {
      const coefficient: number = vals[single]!;
      const column: number = cols[single]!;
      const row: Float64Array = k[column]!;
      row[0] = row[0]! + w * coefficient * coefficient;
      return;
    }
    const begin: number = rowStart[r]!;
    const end: number = rowStart[r + 1]!;
    if (ordered[r] === 1) {
      let first: number = begin;
      for (let a: number = begin; a < end; ++a) {
        const i: number = cols[a]!;
        const row: Float64Array = k[i]!;
        const weighted: number = w * vals[a]!;
        while (cols[first]! < i) ++first;
        for (let b: number = first; b < end; ++b) {
          const offset: number = cols[b]! - i;
          row[offset] = row[offset]! + weighted * vals[b]!;
        }
      }
      return;
    }
    if (factorOrder !== undefined) {
      const entries: Int32Array = factorOrder.entries;
      const orderStart: number = factorOrder.start[r] ?? 0;
      let first: number = begin;
      for (let a: number = begin; a < end; ++a) {
        const position: number = entries[orderStart + a - begin]!;
        const i: number = cols[position]!;
        const row: Float64Array = k[i]!;
        const weighted: number = w * vals[position]!;
        while (cols[entries[orderStart + first - begin]!]! < i) ++first;
        for (let b: number = first; b < end; ++b) {
          const other: number = entries[orderStart + b - begin]!;
          const offset: number = cols[other]! - i;
          row[offset] = row[offset]! + weighted * vals[other]!;
        }
      }
      return;
    }
    for (let a: number = begin; a < end; ++a) {
      const i: number = cols[a]!;
      const row: Float64Array = k[i]!;
      const weighted: number = w * vals[a]!;
      for (let b: number = begin; b < end; ++b) {
        const j: number = cols[b]!;
        if (j < i) continue;
        const offset: number = j - i;
        row[offset] = row[offset]! + weighted * vals[b]!;
      }
    }
  }

  function solveDirection(
    substitute: ReturnType<typeof prepareHumanQuadraticSubstitute>,
    target: number,
    hasSecond: boolean,
  ): void {
    for (let i: number = 0; i < n; ++i) rhs[i] = -dual[i]!;
    for (let rIdx: number = 0; rIdx < liveRowCount; ++rIdx) {
      const r: number = liveRows[rIdx]!;
      let push: number = 0;
      const base: number = 2 * r;
      for (let side: number = 0; side < 2; ++side) {
        const j: number = base + side;
        if (live[j] === 0) continue;
        let at: number = -primal[j]!;
        if (free[j] === 0) {
          const rc: number =
            lambda[j]! * t[j]! - target + (hasSecond ? secondT[j]! : 0);
          at += rc / lambda[j]!;
        }
        if (soft[j] === 1) {
          const rs: number =
            nu[j]! * e[j]! - target + (hasSecond ? secondE[j]! : 0);
          at -= (rs + e[j]! * excess[j]!) / nu[j]!;
        }
        rho[j] = at;
        push += (side === 0 ? 1 : -1) * stiff[j]! * at;
      }
      if (push === 0) continue;
      const end: number = rowStart[r + 1]!;
      for (let a: number = rowStart[r]!; a < end; ++a)
        rhs[cols[a]!] = rhs[cols[a]!]! + vals[a]! * push;
    }
    // A fixed variable's identity row takes no step.
    for (let f: number = 0; f < fixedCount; ++f) rhs[fixedVars[f]!] = 0;
    substitute(rhs, dx);
    productsInto(dx, along);
    for (let idx: number = 0; idx < liveCount; ++idx) {
      const j: number = liveIndices[idx]!;
      const moved: number = (j & 1) === 0 ? along[j >> 1]! : -along[j >> 1]!;
      const dl: number = stiff[j]! * (moved - rho[j]!);
      dLambda[j] = dl;
      if (free[j] === 1) continue;
      const lj: number = lambda[j]!;
      const tj: number = t[j]!;
      const rc: number = lj * tj - target + (hasSecond ? secondT[j]! : 0);
      dT[j] = (-rc - tj * dl) / lj;
      if (soft[j] === 1) {
        const nuj: number = nu[j]!;
        const ej: number = e[j]!;
        const rs: number = nuj * ej - target + (hasSecond ? secondE[j]! : 0);
        const dnu: number = excess[j]! - dl;
        dNu[j] = dnu;
        dE[j] = (-rs - ej * dnu) / nuj;
      }
    }
  }

  function longestStep(): number {
    let step: number = Infinity;
    for (let idx: number = 0; idx < boundCount; ++idx) {
      const j: number = boundIndices[idx]!;
      if (dT[j]! < 0) step = Math.min(step, -t[j]! / dT[j]!);
      if (dLambda[j]! < 0) step = Math.min(step, -lambda[j]! / dLambda[j]!);
      if (soft[j] === 0) continue;
      if (dE[j]! < 0) step = Math.min(step, -e[j]! / dE[j]!);
      if (dNu[j]! < 0) step = Math.min(step, -nu[j]! / dNu[j]!);
    }
    return step;
  }

  let matrices: IHumanQuadraticWorkspaceFactor | undefined;
  let substitute:
    | ReturnType<typeof prepareHumanQuadraticSubstitute>
    | undefined;

  return (start: IPoint): IRun => {
    x.set(start.x);
    t.set(start.t);
    lambda.set(start.lambda);
    e.set(start.e);
    nu.set(start.nu);
    let fair: IAutoMovieMotionHumanQuadraticProgram.IState | undefined;

    // The last iterate that met `ACCURACY`, with its point: the further
    // Newton steps below only confirm it, so where one of them is spoilt (a
    // reduced system near the solution grows rows rounding makes dependent,
    // and a step through them can raise the residuals again) or the solve
    // ends otherwise short, this iterate is the solve's answer, converged.
    let kept: IRun | undefined;

    // The last step's size against the iterate's, largest components. The
    // residuals alone do not bound the iterate's error where the curvature is
    // badly conditioned (a second-difference chain's least curvature is its
    // length to the minus fourth: a residual of 1e-8 left a twenty-variable
    // chain 1.6e-6 off its minimiser), so the solve ends only once a Newton
    // step no longer moves the iterate by more than the accuracy, or once the
    // residuals have held through a further Newton step (which, on a
    // quadratic program whose active ends are found, lands on the minimiser
    // to the factor's accuracy; a degenerate end can keep a step from
    // vanishing, and must not keep the solve from ending).
    let moved: number = Infinity;
    let held: number = 0;

    // The residuals are read once more after the last iteration's step, so
    // the iterate returned is the last one, tested as every other is.
    for (let it: number = 0; it <= ITERATIONS; ++it) {
      // The residuals of the unregularised conditions at the iterate.
      productsInto(x, value);
      curvature(x, dual);
      let curved: number = 0;
      for (let i: number = 0; i < n; ++i) {
        const d: number = dual[i]!;
        curved = Math.max(curved, Math.abs(d));
        dual[i] = d + q[i]!;
      }
      pulled.fill(0);
      let gap: number = 0;
      let missed: number = 0;
      let weighed: number = 0;
      let reached: number = 0;
      for (let r: number = 0; r < m; ++r) {
        const vr: number = value[r]!;
        reached = Math.max(reached, Math.abs(vr));
        let multiplier: number = 0;
        const base: number = 2 * r;
        for (let side: number = 0; side < 2; ++side) {
          const j: number = base + side;
          if (live[j] === 0) continue;
          const c: number = side === 0 ? vr : -vr;
          const lj: number = lambda[j]!;
          multiplier += side === 0 ? lj : -lj;
          if (free[j] === 1) {
            const p: number = c - bound[j]!;
            primal[j] = p;
            missed = Math.max(missed, Math.abs(p));
            stiff[j] = 1 / EQUAL;
            continue;
          }
          const tj: number = t[j]!;
          const ej: number = e[j]!;
          const p: number = c - ej + tj - bound[j]!;
          primal[j] = p;
          missed = Math.max(missed, Math.abs(p));
          gap += lj * tj;
          if (soft[j] === 1) {
            // The excess's stationarity, against its own terms: its
            // rounding grows with the weight.
            const wr: number = weight[r]!;
            const nuj: number = nu[j]!;
            const ex: number = wr - lj - nuj;
            excess[j] = ex;
            weighed = Math.max(
              weighed,
              Math.abs(ex) / Math.max(1, wr + lj + nuj),
            );
            gap += nuj * ej;
            stiff[j] = 1 / (tj / lj + ej / nuj);
          } else {
            stiff[j] = 1 / (tj / lj + 0);
          }
        }
        if (multiplier === 0) continue;
        const end: number = rowStart[r + 1]!;
        for (let a: number = rowStart[r]!; a < end; ++a)
          pulled[cols[a]!] = pulled[cols[a]!]! + vals[a]! * multiplier;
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
        const p: number = pulled[i]!;
        drawn = Math.max(drawn, Math.abs(p));
        const di: number = dual[i]! + p;
        dual[i] = di;
        stationary = Math.max(stationary, Math.abs(di));
      }
      const mu: number = pairs === 0 ? 0 : gap / pairs;

      // Only a step whose readings all stay below infinity continues. A
      // diverged step's own 0 / 0 or Infinity - Infinity stiffness reads no
      // value at all, which this bound refuses as well.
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
        kept = {
          state: unscaled(x, value, lambda),
          converged: true,
          point: save(x, t, lambda, e, nu),
        };
        if (moved <= ACCURACY || ++held >= 2) return kept;
      } else held = 0;

      // The last iterate within the accepted accuracy is kept, should the
      // solve end short of the accuracy it aims at.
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
      // (LAPACK 6ec7f2bc, DPBTF2 and DPBTRS). Cholesky overwrites the packed
      // forward rows before either predictor or corrector reads them.
      matrices = system(matrices);
      const kRows: Float64Array[] = matrices.system;
      for (let rIdx: number = 0; rIdx < liveRowCount; ++rIdx) {
        const r: number = liveRows[rIdx]!;
        const both: number = stiff[2 * r]! + stiff[2 * r + 1]!;
        if (both > 0) addRow(kRows, r, both);
      }
      // A fixed variable's row and column are the identity's: the factor
      // keeps them so, and the step leaves the variable where it is held.
      for (let f: number = 0; f < fixedCount; ++f) {
        const i: number = fixedVars[f]!;
        const row: Float64Array = kRows[i]!;
        row.fill(0);
        row[0] = 1;
        for (let j: number = Math.max(0, i - band); j < i; ++j)
          kRows[j]![i - j] = 0;
      }
      // A row whose radicand falls under the rounding of its own inner
      // product (Higham 2002, section 3.1: w terms carry w machine epsilons)
      // is dependent, and its pivot is skipped (Wright 1999).
      factorHumanQuadraticBand(matrices, (band + 1) * Number.EPSILON);
      substitute ??= prepareHumanQuadraticSubstitute(matrices);

      // The predictor, and the centring its longest step asks for.
      solveDirection(substitute, 0, false);
      if (pairs !== 0 && mu > 0) {
        const affine: number = Math.min(1, longestStep());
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
        const centring: number = (left / pairs / mu) ** 3;
        solveDirection(substitute, centring * mu, true);
      }

      // One step for every variable, short of the boundary.
      const length: number = Math.min(1, BOUNDARY * longestStep());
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
  };
}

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
