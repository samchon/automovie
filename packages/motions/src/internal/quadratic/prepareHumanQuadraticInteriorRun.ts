import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import { factorHumanQuadraticBand } from "./factorHumanQuadraticBand";
import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import type { IHumanQuadraticInteriorRunResult } from "./IHumanQuadraticInteriorRunResult";
import type { IHumanQuadraticInteriorRunScope } from "./IHumanQuadraticInteriorRunScope";
import type { IHumanQuadraticInteriorSessionPoint } from "./IHumanQuadraticInteriorSessionPoint";
import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";
import { prepareHumanQuadraticCurvature } from "./prepareHumanQuadraticCurvature";
import { prepareHumanQuadraticInteriorSessionSave } from "./prepareHumanQuadraticInteriorSessionSave";
import { prepareHumanQuadraticInteriorSessionUnscaled } from "./prepareHumanQuadraticInteriorSessionUnscaled";
import { prepareHumanQuadraticRow } from "./prepareHumanQuadraticRow";
import { prepareHumanQuadraticSubstitute } from "./prepareHumanQuadraticSubstitute";
import { prepareHumanQuadraticSystem } from "./prepareHumanQuadraticSystem";

/*
 * One interior-point solve from an iterate, cold or warm
 * (`prepareHumanQuadraticInterior`): Mehrotra's predictor and corrector on the
 * reduced system until the residuals meet `ACCURACY` and hold through one
 * further Newton step.
 * Parameter scope: The equilibrated program, its ends and its fixed variables.
 * Returns: The reader, from the iterate, of the state the solve ends with,
 * whether it met `ACCURACY`, and the point it met it at.
 */
export function prepareHumanQuadraticInteriorRun(
  scope: Pick<IHumanQuadraticInteriorRunScope, ScopeKey>,
): (start: IPoint) => IRun {
  const { s, live, soft, free, pairs, fixed }: Pick<
    IHumanQuadraticInteriorRunScope,
    ScopeKey
  > = scope;
  const { n, m, band, qNorm }: IHumanQuadraticBandScaled = s;
  const ends: number = live.length;
  const rows: readonly ReturnType<typeof prepareHumanQuadraticRow>[] =
    Array.from({ length: m }, (_: unknown, r: number) =>
      prepareHumanQuadraticRow(s, r),
    );
  const system: ReturnType<typeof prepareHumanQuadraticSystem> =
    prepareHumanQuadraticSystem(s, REGULAR);
  const products: ReturnType<typeof prepareProducts> = prepareProducts(s);
  const residuals: ReturnType<typeof prepareResiduals> = prepareResiduals(
    scope,
    products,
  );
  const direction: ReturnType<typeof prepareDirection> = prepareDirection(
    scope,
    products,
  );
  const longest: ReturnType<typeof prepareLongest> = prepareLongest(scope);
  const save: ReturnType<typeof prepareHumanQuadraticInteriorSessionSave> =
    prepareHumanQuadraticInteriorSessionSave(s);
  const unscaled: ReturnType<
    typeof prepareHumanQuadraticInteriorSessionUnscaled
  > = prepareHumanQuadraticInteriorSessionUnscaled(s);
  return (start: IPoint): IRun => {
    let { x, t, lambda, e, nu }: IPoint = start;
    let fair: IAutoMovieMotionHumanQuadraticProgram.IState | undefined;
    let matrices: IHumanQuadraticWorkspaceFactor | undefined;
    let substitute:
      | ReturnType<typeof prepareHumanQuadraticSubstitute>
      | undefined;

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
      const at: IResiduals = residuals({ x, t, lambda, e, nu });
      lambda = at.lambda;
      const { mu, stationary, missed, weighed }: IResiduals = at;
      // Only a step whose readings all stay below infinity continues. A
      // diverged step's own 0 / 0 or Infinity - Infinity stiffness reads no
      // value at all, which this bound refuses as well.
      const readable: boolean =
        stationary < Infinity &&
        missed < Infinity &&
        weighed < Infinity &&
        mu < Infinity;
      if (!readable) return kept ?? { state: undefined, converged: false };
      function within(accuracy: number): boolean {
        return (
          stationary <= accuracy * Math.max(1, at.curved, at.drawn, qNorm) &&
          missed <= accuracy * Math.max(1, at.reached) &&
          weighed <= accuracy &&
          mu <= accuracy
        );
      }
      if (within(ACCURACY)) {
        kept = {
          state: unscaled(x, at.value, lambda),
          converged: true,
          point: save(x, t, lambda, e, nu),
        };
        if (moved <= ACCURACY || ++held >= 2) return kept;
      } else held = 0;

      // The last iterate within the accepted accuracy is kept, should the
      // solve end short of the accuracy it aims at.
      if (kept === undefined && within(ACCEPTED))
        fair = unscaled(x, at.value, lambda);
      if (it === ITERATIONS) break;

      // Refill the band consumed in place by the preceding factorization
      // (LAPACK 6ec7f2bc, DPBTF2 and DPBTRS). Cholesky overwrites the packed
      // forward rows before either predictor or corrector reads them.
      matrices = system(matrices);
      for (let r: number = 0; r < m; ++r) {
        const both: number = at.stiff[2 * r]! + at.stiff[2 * r + 1]!;
        if (both > 0) rows[r]!(matrices.system, both);
      }
      // A fixed variable's row and column are the identity's: the factor
      // keeps them so, and the step leaves the variable where it is held.
      for (let f: number = 0; f < fixed.variables.length; ++f) {
        const i: number = fixed.variables[f]!;
        const row: Float64Array = matrices.system[i]!;
        row.fill(0);
        row[0] = 1;
        for (let j: number = Math.max(0, i - band); j < i; ++j)
          matrices.system[j]![i - j] = 0;
      }
      // A row whose radicand falls under the rounding of its own inner
      // product (Higham 2002, section 3.1: w terms carry w machine epsilons)
      // is dependent, and its pivot is skipped (Wright 1999).
      factorHumanQuadraticBand(matrices, (band + 1) * Number.EPSILON);
      substitute ??= prepareHumanQuadraticSubstitute(matrices);
      const point: IPoint = { x, t, lambda, e, nu };

      // The predictor, and the centring its longest step asks for.
      let step: IStep = direction(point, at, substitute, 0, undefined);
      if (pairs !== 0 && mu > 0) {
        const affine: number = Math.min(1, longest(point, step));
        let left: number = 0;
        const second: ISecond = {
          t: new Float64Array(ends),
          e: new Float64Array(ends),
        };
        for (let j: number = 0; j < ends; ++j) {
          if (live[j] === 0 || free[j] === 1) continue;
          left +=
            (lambda[j]! + affine * step.lambda[j]!) *
            (t[j]! + affine * step.t[j]!);
          second.t[j] = step.lambda[j]! * step.t[j]!;
          if (soft[j] === 0) continue;
          left +=
            (nu[j]! + affine * step.nu[j]!) * (e[j]! + affine * step.e[j]!);
          second.e[j] = step.nu[j]! * step.e[j]!;
        }
        const centring: number = (left / pairs / mu) ** 3;
        step = direction(point, at, substitute, centring * mu, second);
      }

      // One step for every variable, short of the boundary.
      const length: number = Math.min(1, BOUNDARY * longest(point, step));
      if (length <= LEAST) return kept ?? { state: fair, converged: false };
      let far: number = 0;
      let size: number = 1;
      x = x.map((v: number, i: number): number => v + length * step.x[i]!);
      for (let i: number = 0; i < n; ++i) {
        far = Math.max(far, Math.abs(step.x[i]!));
        size = Math.max(size, Math.abs(x[i]!));
      }
      moved = (length * far) / size;
      // An end that is not live takes no step.
      lambda = lambda.map((v: number, j: number): number =>
        live[j] === 0 ? v : v + length * step.lambda[j]!,
      );
      t = t.map((v: number, j: number): number =>
        live[j] === 0 || free[j] === 1 ? v : v + length * step.t[j]!,
      );
      e = e.map((v: number, j: number): number =>
        live[j] === 0 || free[j] === 1 || soft[j] === 0
          ? v
          : v + length * step.e[j]!,
      );
      nu = nu.map((v: number, j: number): number =>
        live[j] === 0 || free[j] === 1 || soft[j] === 0
          ? v
          : v + length * step.nu[j]!,
      );
    }
    return kept ?? { state: fair, converged: false };
  };
}

/*
 * Each row's product with a vector of the variables.
 * Parameter s: The equilibrated program.
 * Returns: The reader of the products from the vector.
 */
function prepareProducts({
  m,
  start,
  cols,
  vals,
}: IHumanQuadraticBandScaled): (of: Float64Array) => Float64Array {
  return (of: Float64Array): Float64Array => {
    const out: Float64Array = new Float64Array(m);
    for (let r: number = 0; r < m; ++r) {
      let sum: number = 0;
      const end: number = start[r + 1]!;
      for (let a: number = start[r]!; a < end; ++a)
        sum += vals[a]! * of[cols[a]!]!;
      out[r] = sum;
    }
    return out;
  };
}

/*
 * The residuals of the unregularised conditions.
 * Parameter scope: The equilibrated program, its ends and its fixed variables.
 * Parameter products: The rows' products (`prepareProducts`).
 * Returns: The reader at an iterate.
 */
function prepareResiduals(
  {
    s,
    live,
    soft,
    free,
    bound,
    pairs,
    fixed,
  }: Pick<IHumanQuadraticInteriorRunScope, ScopeKey>,
  products: ReturnType<typeof prepareProducts>,
): (point: IPoint) => IResiduals {
  const { n, m, start, cols, vals, weight, q }: IHumanQuadraticBandScaled = s;
  const curvature: ReturnType<typeof prepareHumanQuadraticCurvature> =
    prepareHumanQuadraticCurvature(s);
  return ({ x, t, lambda, e, nu }: IPoint): IResiduals => {
    const primal: Float64Array = new Float64Array(live.length);
    const excess: Float64Array = new Float64Array(live.length);
    const stiff: Float64Array = new Float64Array(live.length);
    const value: Float64Array = products(x);
    const dual: Float64Array = new Float64Array(n);
    curvature(x, dual);
    let curved: number = 0;
    for (let i: number = 0; i < n; ++i) {
      curved = Math.max(curved, Math.abs(dual[i]!));
      dual[i] = dual[i]! + q[i]!;
    }
    const pulled: Float64Array = new Float64Array(n);
    let gap: number = 0;
    let missed: number = 0;
    let weighed: number = 0;
    let reached: number = 0;
    for (let r: number = 0; r < m; ++r) {
      reached = Math.max(reached, Math.abs(value[r]!));
      let multiplier: number = 0;
      for (let side: number = 0; side < 2; ++side) {
        const j: number = 2 * r + side;
        if (live[j] === 0) continue;
        const c: number = side === 0 ? value[r]! : -value[r]!;
        multiplier += side === 0 ? lambda[j]! : -lambda[j]!;
        if (free[j] === 1) {
          primal[j] = c - bound[j]!;
          missed = Math.max(missed, Math.abs(primal[j]!));
          stiff[j] = 1 / EQUAL;
          continue;
        }
        primal[j] = c - e[j]! + t[j]! - bound[j]!;
        missed = Math.max(missed, Math.abs(primal[j]!));
        gap += lambda[j]! * t[j]!;
        if (soft[j] === 1) {
          // The excess's stationarity, against its own terms: its
          // rounding grows with the weight.
          excess[j] = weight[r]! - lambda[j]! - nu[j]!;
          weighed = Math.max(
            weighed,
            Math.abs(excess[j]!) /
              Math.max(1, weight[r]! + lambda[j]! + nu[j]!),
          );
          gap += nu[j]! * e[j]!;
        }
        stiff[j] =
          1 / (t[j]! / lambda[j]! + (soft[j] === 1 ? e[j]! / nu[j]! : 0));
      }
      if (multiplier === 0) continue;
      const end: number = start[r + 1]!;
      for (let a: number = start[r]!; a < end; ++a)
        pulled[cols[a]!] = pulled[cols[a]!]! + vals[a]! * multiplier;
    }
    // A fixed variable's row draws what cancels the rest of its
    // stationarity, its multiplier read from that pull, which joins the
    // others in the scale stationarity is read against.
    const multipliers: Float64Array = Float64Array.from(lambda);
    for (let f: number = 0; f < fixed.variables.length; ++f) {
      const i: number = fixed.variables[f]!;
      const pull: number = -(dual[i]! + pulled[i]!);
      multipliers[2 * fixed.rows[f]!] = pull / fixed.coefficients[f]!;
      pulled[i] = pulled[i]! + pull;
    }
    let stationary: number = 0;
    let drawn: number = 0;
    for (let i: number = 0; i < n; ++i) {
      drawn = Math.max(drawn, Math.abs(pulled[i]!));
      dual[i] = dual[i]! + pulled[i]!;
      stationary = Math.max(stationary, Math.abs(dual[i]!));
    }
    return {
      lambda: multipliers,
      value,
      dual,
      primal,
      excess,
      stiff,
      curved,
      drawn,
      reached,
      stationary,
      missed,
      weighed,
      mu: pairs === 0 ? 0 : gap / pairs,
    };
  };
}

/*
 * The step for a centring of the products.
 * Parameter scope: The equilibrated program, its ends and its fixed variables.
 * Parameter products: The rows' products (`prepareProducts`).
 * Returns: The reader of the step from the iterate, its residuals, its factor's
 * substitution, the target of the products, and the predictor's products where
 * they are added: `rho` per end, the reduced system's solve, then each end's
 * own steps.
 */
function prepareDirection(
  {
    s,
    live,
    soft,
    free,
    fixed,
  }: Pick<IHumanQuadraticInteriorRunScope, ScopeKey>,
  products: ReturnType<typeof prepareProducts>,
): (
  point: IPoint,
  at: IResiduals,
  substitute: ReturnType<typeof prepareHumanQuadraticSubstitute>,
  target: number,
  second: ISecond | undefined,
) => IStep {
  const { m, start, cols, vals }: IHumanQuadraticBandScaled = s;
  const ends: number = live.length;
  return (
    { t, lambda, e, nu }: IPoint,
    { dual, primal, excess, stiff }: IResiduals,
    substitute: ReturnType<typeof prepareHumanQuadraticSubstitute>,
    target: number,
    second: ISecond | undefined,
  ): IStep => {
    const rho: Float64Array = new Float64Array(ends);
    const rhs: Float64Array = dual.map((v: number): number => -v);
    for (let r: number = 0; r < m; ++r) {
      let push: number = 0;
      for (let side: number = 0; side < 2; ++side) {
        const j: number = 2 * r + side;
        if (live[j] === 0) continue;
        let at: number = -primal[j]!;
        if (free[j] === 0) {
          const rc: number =
            lambda[j]! * t[j]! -
            target +
            (second === undefined ? 0 : second.t[j]!);
          at += rc / lambda[j]!;
        }
        if (soft[j] === 1) {
          const rs: number =
            nu[j]! * e[j]! - target + (second === undefined ? 0 : second.e[j]!);
          at -= (rs + e[j]! * excess[j]!) / nu[j]!;
        }
        rho[j] = at;
        push += (side === 0 ? 1 : -1) * stiff[j]! * at;
      }
      if (push === 0) continue;
      const end: number = start[r + 1]!;
      for (let a: number = start[r]!; a < end; ++a)
        rhs[cols[a]!] = rhs[cols[a]!]! + vals[a]! * push;
    }
    // A fixed variable's identity row takes no step.
    for (let f: number = 0; f < fixed.variables.length; ++f)
      rhs[fixed.variables[f]!] = 0;
    const dx: Float64Array = substitute(rhs);
    const along: Float64Array = products(dx);
    const dLambda: Float64Array = new Float64Array(ends);
    const dT: Float64Array = new Float64Array(ends);
    const dE: Float64Array = new Float64Array(ends);
    const dNu: Float64Array = new Float64Array(ends);
    for (let j: number = 0; j < ends; ++j) {
      if (live[j] === 0) continue;
      const moved: number = (j & 1) === 0 ? along[j >> 1]! : -along[j >> 1]!;
      dLambda[j] = stiff[j]! * (moved - rho[j]!);
      if (free[j] === 1) continue;
      const rc: number =
        lambda[j]! * t[j]! - target + (second === undefined ? 0 : second.t[j]!);
      dT[j] = (-rc - t[j]! * dLambda[j]!) / lambda[j]!;
      if (soft[j] === 1) {
        const rs: number =
          nu[j]! * e[j]! - target + (second === undefined ? 0 : second.e[j]!);
        dNu[j] = excess[j]! - dLambda[j]!;
        dE[j] = (-rs - e[j]! * dNu[j]!) / nu[j]!;
      }
    }
    return { x: dx, t: dT, lambda: dLambda, e: dE, nu: dNu };
  };
}

/*
 * The longest step that keeps every slack and multiplier nonnegative.
 * Parameter scope: The program's ends.
 * Returns: The reader from the iterate and its step; unbounded where none falls.
 */
function prepareLongest({
  live,
  soft,
  free,
}: Pick<IHumanQuadraticInteriorRunScope, ScopeKey>): (
  point: IPoint,
  step: IStep,
) => number {
  return ({ t, lambda, e, nu }: IPoint, d: IStep): number => {
    let step: number = Infinity;
    for (let j: number = 0; j < live.length; ++j) {
      if (live[j] === 0 || free[j] === 1) continue;
      if (d.t[j]! < 0) step = Math.min(step, -t[j]! / d.t[j]!);
      if (d.lambda[j]! < 0) step = Math.min(step, -lambda[j]! / d.lambda[j]!);
      if (soft[j] === 0) continue;
      if (d.e[j]! < 0) step = Math.min(step, -e[j]! / d.e[j]!);
      if (d.nu[j]! < 0) step = Math.min(step, -nu[j]! / d.nu[j]!);
    }
    return step;
  };
}

/*
 * Iterations at most, a guard behind the residual test: ECOS's documented
 * default `max_iters` of 100 (Domahidi, Chu and Boyd 2013, "ECOS: An SOCP
 * solver for embedded systems", ECC; the solver's settings), an interior-point
 * method of the same predictor-corrector kind, whose iteration count does not
 * grow with the conditioning that slows a first-order method; a solve that
 * needs more is treated as failed and left to OSQP.
 */
const ITERATIONS: number = 100;

/*
 * The share of the longest positive step taken, so no slack or multiplier
 * reaches zero: this solver's value, provisional and unsourced, the customary
 * fraction to the boundary.
 */
const BOUNDARY: number = 0.995;

/*
 * A step length at or below which the iteration has stalled and the solve
 * fails: this solver's value, provisional and unsourced.
 */
const LEAST: number = 1e-10;

/*
 * The reduced matrix's added diagonal, in the equilibrated units where the
 * curvature's and the rows' entries are of order one: this solver's value,
 * provisional and unsourced, the square root of a double's rounding short of an
 * order, so it shifts no step by more than the factor's own accuracy.
 */
const REGULAR: number = 1e-9;

/*
 * An equality row's dual regularisation, in the equilibrated units: this
 * solver's value, provisional and unsourced, small enough that an iteration
 * leaves a millionth of its multiplier's step in the row's residual and large
 * enough that the step's cancellation `a.Delta x + r`, of a double's rounding,
 * moves the multiplier by no more than 1e-10.
 */
const EQUAL: number = 1e-6;

/*
 * The residuals' relative accuracy the solve aims at, on the equilibrated data:
 * this solver's value, provisional and unsourced, the square root of a double's
 * rounding, which a Newton iteration on a quadratic program reaches once its
 * active ends are found.
 */
const ACCURACY: number = 1e-8;

/*
 * The residuals' relative accuracy accepted from a solve that ends short of
 * `ACCURACY`: a thousandth of the OSQP solve's relative tolerance
 * (`HumanQuadraticProgram.TOLERANCE`), this solver's value, provisional, so an
 * accepted answer is never looser than the fallback's own.
 */
const ACCEPTED: number = 1e-6;

/*
 * What a run reads of its program.
 */
type ScopeKey = "s" | "live" | "soft" | "free" | "bound" | "pairs" | "fixed";

/*
 * An iterate, and the step from one.
 */
interface IPoint {
  x: Float64Array;
  t: Float64Array;
  lambda: Float64Array;
  e: Float64Array;
  nu: Float64Array;
}

type IStep = IPoint;

/*
 * The predictor's products, added by the corrector.
 */
interface ISecond {
  t: Float64Array;
  e: Float64Array;
}

/*
 * An iterate's residuals, its fixed variables' multipliers among the others.
 */
interface IResiduals {
  lambda: Float64Array;
  value: Float64Array;
  dual: Float64Array;
  primal: Float64Array;
  excess: Float64Array;
  stiff: Float64Array;
  curved: number;
  drawn: number;
  reached: number;
  stationary: number;
  missed: number;
  weighed: number;
  mu: number;
}

/*
 * A run's end, and the point it met `ACCURACY` at.
 */
interface IRun extends IHumanQuadraticInteriorRunResult {
  point?: IHumanQuadraticInteriorSessionPoint;
}
