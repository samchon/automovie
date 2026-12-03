import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import { prepareHumanQuadraticInteriorRun } from "./prepareHumanQuadraticInteriorRun";
import type { IHumanQuadraticInteriorRunFixed } from "./IHumanQuadraticInteriorRunFixed";
import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import { humanQuadraticPreparationScaled } from "./humanQuadraticPreparationScaled";
import { humanQuadraticInteriorSessionWarm } from "./humanQuadraticInteriorSessionWarm";
import type { IHumanQuadraticInteriorSessionSession } from "./IHumanQuadraticInteriorSessionSession";

/*
 * A banded convex quadratic program (`HumanQuadraticProgram.IProblem`) solved
 * by an infeasible-start primal-dual interior-point method with Mehrotra's
 * predictor and corrector, the scheme HPIPM implements (Frison and Diehl 2020,
 * "HPIPM: a high-performance quadratic programming framework for model
 * predictive control", sections 3.1, 3.3 and 4.2), on the data equilibrated as
 * the OSQP solve equilibrates them (`humanQuadraticPreparationScaled`).
 *
 * The program. Each row `l <= a.x <= u` gives one inequality per finite end,
 * `c.x - e <= b` with `c = a, b = u` for the upper and `c = -a, b = -l` for the
 * lower; a hard row has no `e`, a soft row of weight `w` has `e >= 0` at the
 * cost `w e`, which is its exact l1 penalty (the slack of Schulman et al. 2013,
 * their (6)). With a slack `t >= 0` and multipliers `lambda >= 0` of the
 * inequality and `nu >= 0` of `e >= 0`, the optimality conditions are
 *
 *     P x + q + sum c lambda = 0          (r_d)
 *     c.x - e + t - b = 0                 (r_p)
 *     w - lambda - nu = 0                 (r_e, soft ends)
 *     lambda t = tau,  nu e = tau         (r_c, r_s)
 *
 * With `tau` driven to zero. Newton's step on them, after `Delta t`, `Delta e`
 * and `Delta nu` are eliminated end by end (`Delta nu = r_e - Delta lambda`,
 * `Delta t = (-r_c - t Delta lambda) / lambda`, `Delta e = (-r_s - e Delta nu)
 * / nu`), leaves per end
 *
 *     Delta lambda = d (c.Delta x - rho),   d = 1 / (t / lambda + e / nu),
 *     rho = -r_p - (r_s + e r_e) / nu + r_c / lambda
 *
 * (the `e` terms absent for a hard end), and for the variables the reduced
 * system
 *
 *     (P + sum d a a^T) Delta x = -r_d + sum c d rho,
 *
 * HPIPM's (6), `H + C^T T^-1 Lambda C`, its slacks eliminated at a cost linear
 * in their number (their section 2). Every row couples variables within the
 * band, so the reduced matrix is banded and is factored by the banded Cholesky
 * factorisation the OSQP solve uses, at `O(n w^2)` an iteration for `n`
 * variables of half-bandwidth `w - 1`; a row of one coefficient, a variable's
 * bound, adds one diagonal entry.
 *
 * Each iteration factors once and solves twice: the predictor with `tau = 0`,
 * then the corrector with `tau = sigma mu` and the predictor's products `Delta
 * lambda Delta t` and `Delta nu Delta e` added to `r_c` and `r_s`, where `mu`
 * is the mean complementarity product and `sigma = (mu_aff / mu)^3` from the
 * mean the predictor's longest step would leave. One step length serves the
 * primal and the dual variables: the full Newton step, or `BOUNDARY` of the
 * longest that keeps every `t`, `e`, `lambda` and `nu` positive where that is
 * shorter. The reduced matrix takes `REGULAR` on its diagonal so that it is
 * definite where the curvature and the rows leave a direction free; the
 * residuals are read on the unregularised conditions at every iteration, so the
 * regularisation changes steps, never the point converged to (HPIPM regularises
 * the same way, section 4.2).
 *
 * A hard row with equal ends is one equation `a.x = b` with a multiplier of
 * either sign and no slack: its step is `Delta lambda = (a.Delta x + r) /
 * EQUAL` for its residual `r = a.x - b`, the regularised equation `a. Delta x -
 * EQUAL Delta lambda = -r` (the dual regularisation of OSQP's polishing system,
 * Stellato et al. 2020, their (30)), so it enters the reduced matrix as `a a^T
 * / EQUAL` and takes no part in the step length or the centring; each iteration
 * leaves `EQUAL Delta lambda` of its residual, which the next removes.
 *
 * A hard equation of one variable fixes that variable instead, as Ipopt removes
 * a fixed variable from the problem by default (`fixed_variable_treatment`
 * `make_parameter`; Wachter and Biegler 2006, "On the implementation of an
 * interior-point filter line-search algorithm for large-scale nonlinear
 * programming", Math Program 106:25): the variable is held at the equation's
 * value from the start, its row and column of the reduced matrix are the
 * identity's, so no step moves it, and its row's multiplier is the one that
 * cancels the variable's stationarity residual. Kept in the reduced matrix as
 * `a a^T / EQUAL`, its pivot sits beside soft rows whose stiffness grows
 * without bound near the solution; the factorisation then takes it for a
 * dependent row and skips it, and the equation's residual stays where it
 * stood. A variable two such equations fix keeps both as equations.
 *
 * The solve ends where the four residuals (stationarity, the rows' equations,
 * each soft end's weight `w - lambda - nu` and the mean product) are within
 * `ACCURACY` of their scales, read on the equilibrated data, and have held
 * through one further Newton step. A soft end's weight residual is the
 * stationarity of its excess `e`, read against its own terms `w + lambda +
 * nu`, as Clarabel reads its dual residual against the norms of its linear
 * term and multipliers (`DefaultInfo::update`,
 * `src/solver/implementations/default/info.rs`): read against the rows'
 * values instead, the rounding of a weight past `ACCURACY` over a double's
 * rounding alone exceeds it, and such a solve never ended. Near the
 * solution the reduced matrix grows rows rounding makes dependent; each such
 * pivot is skipped (`HumanQuadraticCholesky`'s `dependent`, Wright 1999), and
 * where a confirming step is still spoilt by them, or the solve ends short in
 * any other way after an iterate met `ACCURACY`, the last such iterate is the
 * answer, converged. Where none did and `ITERATIONS` are spent or a step length
 * collapses, the last iterate within `ACCEPTED` is returned unconverged;
 * otherwise, and where a number overflows or a hard row holds no variable
 * and excludes zero, the solve returns nothing and the caller solves by OSQP,
 * so a failure here costs time and never an answer.
 *
 * With a session (`IHumanQuadraticInteriorSessionSession`, one caller's solves
 * of one optimisation's subproblems), the session's first solve's variable and
 * cost scales scale every later solve (`humanQuadraticPreparationScaled`'s
 * `fixed`, one pass in place of ten), its last preparation is reused for a
 * program of the same data and scaling, and a program of the same rows as the
 * last converged one starts from its point shifted into the interior
 * (`humanQuadraticInteriorSessionWarm`); a warm solve that ends short of
 * `ACCURACY` is solved again cold.
 * Parameter problem: The program; its storage is unchanged during this synchronous
 * solve.
 * Returns: The reader from the caller's session, unchanged by it; absent, the
 * solve is alone, equilibrated by the ten passes and started cold. It gives the
 * unscaled variables, each row's value (a hard row's within its interval) and
 * multiplier, with status `solved`, undefined when the method did not converge,
 * and the session the caller's next solve takes.
 * For malformed input or noninvertible scaling, as
 * `HumanQuadraticProgram.solve` throws.
 */
export function prepareHumanQuadraticInterior(
  problem: IAutoMovieMotionHumanQuadraticProgram.IProblem,
): (session?: IHumanQuadraticInteriorSessionSession) => ISolved {
  return (session?: IHumanQuadraticInteriorSessionSession): ISolved => {
    // A session's later solves are scaled by its first one's variable and
    // cost scales (`IHumanQuadraticPreparationScaling`).
    const { scaled: s, prepared } = humanQuadraticPreparationScaled(
      problem,
      session?.scaling,
      session?.prepared,
    );
    return solveScaled(s, session, prepared);
  };
}

/*
 * Bind a convex model and its trailing hard trust rows once. A retry changes
 * only their endpoints and the primal-dual start of the numerical solve.
 */
export function prepareHumanQuadraticInteriorBox(
  model: IAutoMovieMotionHumanQuadraticProgram.IProblem,
  trust: readonly IAutoMovieMotionHumanQuadraticProgram.IRow[],
  previous?: IHumanQuadraticInteriorSessionSession,
): (
  bounds: readonly IBoxBound[],
  session?: IHumanQuadraticInteriorSessionSession,
) => ISolved {
  const offset: number = model.rows.length;
  const { scaled, prepared } = humanQuadraticPreparationScaled(
    { ...model, rows: [...model.rows, ...trust] },
    previous?.scaling,
    previous?.prepared,
  );
  return (bounds, session): ISolved => {
    const lo: Float64Array = scaled.lo.slice();
    const hi: Float64Array = scaled.hi.slice();
    for (let i: number = 0; i < bounds.length; ++i) {
      const { l, u }: IBoxBound = bounds[i]!;
      const r: number = offset + i;
      if (l === Infinity || u === -Infinity || l > u)
        throw new RangeError(`Malformed quadratic row ${r}`);
      lo[r] = l * scaled.e[r]!;
      hi[r] = u * scaled.e[r]!;
    }
    return solveScaled({ ...scaled, lo, hi }, session, prepared);
  };
}

type IBoxBound = Pick<IAutoMovieMotionHumanQuadraticProgram.IRow, "l" | "u">;

function solveScaled(
  s: IHumanQuadraticBandScaled,
  session: IHumanQuadraticInteriorSessionSession | undefined,
  prepared: ReturnType<typeof humanQuadraticPreparationScaled>["prepared"],
): ISolved {
  const next: IHumanQuadraticInteriorSessionSession | undefined =
    session === undefined
      ? undefined
      : {
          ...session,
          scaling: session.scaling ?? { d: Float64Array.from(s.d), c: s.c },
          prepared,
        };
  const { n, m, cols, lo, hi, weight, singleton }: IHumanQuadraticBandScaled =
    s;

  // The row of a hard equation of one variable that fixes it, by variable:
  // -1 for none, -2 for a variable two such rows fix, which keep their
  // equations.
  const fixing: Int32Array = new Int32Array(n).fill(-1);
  for (let r: number = 0; r < m; ++r) {
    const single: number = singleton[r]!;
    if (single < 0 || weight[r]! >= 0 || lo[r] !== hi[r]) continue;
    const i: number = cols[single]!;
    fixing[i] = fixing[i] === -1 ? r : -2;
  }
  const fixed: IHumanQuadraticInteriorRunFixed = fixedOf(s, fixing);
  const ends: IEnds | undefined = endsOf(s, fixing);
  if (ends === undefined) return { state: undefined, session: next };
  const run: ReturnType<typeof prepareHumanQuadraticInteriorRun> =
    prepareHumanQuadraticInteriorRun({ s, fixed, ...ends });

  // A session's program of the same rows as its last converged one starts
  // from that point (`humanQuadraticInteriorSessionWarm`); a warm solve that
  // ends short of `ACCURACY` is solved again cold, so every answer is a
  // converged solve's or the cold solve's.
  const warm: IStart | undefined =
    session?.point === undefined
      ? undefined
      : humanQuadraticInteriorSessionWarm(
          s,
          session.point,
          ends.live,
          ends.soft,
          ends.free,
          ends.bound,
        );
  const warmed: IRun | undefined =
    // The point held each fixed variable at its value, up to the rounding
    // of its unscaling.
    warm === undefined ? undefined : run({ ...warm, x: held(warm.x, fixed) });
  const ended: IRun = warmed?.converged
    ? warmed
    : run(coldStart(s, fixed, ends));
  return {
    state: ended.state,
    session:
      next === undefined || ended.point === undefined
        ? next
        : { ...next, point: ended.point },
  };
}

/*
 * The ends: 2r is row r's upper end, 2r + 1 its lower. An end is live when it
 * is finite, its row holds a variable and, soft, it costs. A row fixing its
 * variable has no live end. Undefined where a hard row holds no variable and
 * excludes zero.
 */
function endsOf(
  { m, start, cols, lo, hi, weight, singleton }: IHumanQuadraticBandScaled,
  fixing: Int32Array,
): IEnds | undefined {
  const ends: number = 2 * m;
  const live: Uint8Array = new Uint8Array(ends);
  const soft: Uint8Array = new Uint8Array(ends);
  const free: Uint8Array = new Uint8Array(ends);
  const bound: Float64Array = new Float64Array(ends);
  let pairs: number = 0;
  for (let r: number = 0; r < m; ++r) {
    const hard: boolean = weight[r]! < 0;
    if (start[r + 1] === start[r]) {
      if (hard && (hi[r]! < 0 || lo[r]! > 0)) return undefined;
      continue;
    }
    if (!hard && weight[r] === 0) continue;
    if (singleton[r]! >= 0 && fixing[cols[singleton[r]!]!] === r) continue;
    if (hard && lo[r] === hi[r]) {
      // An equality: one end with a multiplier of either sign.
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
  return { live, soft, free, bound, pairs };
}

/*
 * Each fixed variable at its equation's value, where every start puts it.
 */
function held(
  x: Float64Array,
  fixed: IHumanQuadraticInteriorRunFixed,
): Float64Array {
  const out: Float64Array = Float64Array.from(x);
  for (let f: number = 0; f < fixed.variables.length; ++f)
    out[fixed.variables[f]!] = fixed.values[f]!;
  return out;
}

/*
 * The cold start: the origin, every slack at least a unit, every product at
 * most a unit, so the iterates begin away from every bound in the equilibrated
 * units; each fixed variable at its value.
 */
function coldStart(
  { n, weight }: IHumanQuadraticBandScaled,
  fixed: IHumanQuadraticInteriorRunFixed,
  { live, soft, free, bound }: IEnds,
): IStart {
  const t: Float64Array = new Float64Array(live.length);
  const lambda: Float64Array = new Float64Array(live.length);
  const e: Float64Array = new Float64Array(live.length);
  const nu: Float64Array = new Float64Array(live.length);
  for (let j: number = 0; j < live.length; ++j) {
    if (live[j] === 0 || free[j] === 1) continue;
    t[j] = Math.max(bound[j]!, 1);
    if (soft[j] === 0) lambda[j] = 1 / t[j]!;
    else {
      const w: number = weight[j >> 1]!;
      lambda[j] = Math.min(1 / t[j]!, w / 2);
      nu[j] = w - lambda[j]!;
      e[j] = 1 / Math.max(nu[j]!, 1);
    }
  }
  return { x: held(new Float64Array(n), fixed), t, lambda, e, nu };
}

/*
 * The variables a single row fixes (`fixing[i]` that row, at least 0), each
 * with its row, coefficient and value `b / a`.
 */
function fixedOf(
  s: IHumanQuadraticBandScaled,
  fixing: Int32Array,
): IHumanQuadraticInteriorRunFixed {
  let count: number = 0;
  for (let i: number = 0; i < fixing.length; ++i) if (fixing[i]! >= 0) ++count;
  const out: IHumanQuadraticInteriorRunFixed = {
    variables: new Int32Array(count),
    rows: new Int32Array(count),
    coefficients: new Float64Array(count),
    values: new Float64Array(count),
  };
  let f: number = 0;
  for (let i: number = 0; i < fixing.length; ++i) {
    const r: number = fixing[i]!;
    if (r < 0) continue;
    const coefficient: number = s.vals[s.singleton[r]!]!;
    out.variables[f] = i;
    out.rows[f] = r;
    out.coefficients[f] = coefficient;
    out.values[f++] = s.hi[r]! / coefficient;
  }
  return out;
}

/*
 * A solve's state, and the session the caller's next solve takes, absent for a
 * solve alone.
 */
interface ISolved {
  state: IAutoMovieMotionHumanQuadraticProgram.IState | undefined;
  session: IHumanQuadraticInteriorSessionSession | undefined;
}

/*
 * The rows' ends (`endsOf`).
 */
type IEnds = Omit<
  Parameters<typeof prepareHumanQuadraticInteriorRun>[0],
  "s" | "fixed"
>;

/*
 * A run's start and its end.
 */
type IStart = Parameters<
  ReturnType<typeof prepareHumanQuadraticInteriorRun>
>[0];
type IRun = ReturnType<ReturnType<typeof prepareHumanQuadraticInteriorRun>>;
