import type {
  IAutoMovieMotionHumanQuadraticProgram,
} from "@automovie/interface";

import type {
  IHumanQuadraticInteriorSessionSession,
} from "./IHumanQuadraticInteriorSessionSession";
import type {
  IHumanQuadraticInteriorSolution as ISolved,
} from "./IHumanQuadraticInteriorSolution";
import {
  humanQuadraticPreparationScaled,
} from "./humanQuadraticPreparationScaled";
import {
  solveScaledHumanQuadraticInterior as solveScaled,
} from "./solveScaledHumanQuadraticInterior";

/**
 * Prepare an interior-point solve of a banded convex quadratic program.
 *
 * The program (`HumanQuadraticProgram.IProblem`) is solved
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
 * pivot is skipped (`factorHumanQuadraticBand`'s `dependent`, Wright 1999), and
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
 *
 * `problem`'s storage stays unchanged through this synchronous solve. The
 * reader takes the caller's session, which it leaves unchanged; without one,
 * the solve is alone, equilibrated by the ten passes and started cold. It
 * returns the unscaled variables, each row's value (a hard row's within its
 * interval) and multiplier with status `solved`, undefined when the method
 * did not converge, and the session for the caller's next solve. Refuses
 * malformed input or noninvertible scaling, as `HumanQuadraticProgram.solve`
 * does.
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
