import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { humanQuadraticProgramMultipliers } from "../../../../../packages/motions/src/posture/internal/humanQuadraticProgramMultipliers";
import { humanQuadraticProgramSolve } from "../../../../../packages/motions/src/posture/internal/humanQuadraticProgramSolve";
import {
  prepareHumanQuadraticInterior,
} from "../../../../../packages/motions/src/posture/internal/prepareHumanQuadraticInterior";
import { prepareHumanQuadraticValue } from "../../../../../packages/motions/src/posture/internal/prepareHumanQuadraticValue";
import { nclose } from "../../internal/nclose";

/**
 * `HumanQuadraticProgram` minimises `½ xᵀPx + qᵀx` over hard and soft rows
 * (OSQP, Stellato et al. 2020), the curvature stored as its band (`p[i][j]` the
 * entry `(i, i + j)`).
 *
 * Scenarios:
 *
 * 1. Free: P = diag(2, 4), q = (−2, −8); the minimiser is −P⁻¹q = (1, 2) and the
 *    value there `½(2 + 16) − 18` = −9.
 * 2. One hard row: P = I, q = (−2, −2) under x₀ + x₁ ≤ 2; the free minimiser (2,
 *    2) is projected onto the row: (1, 1), the row's multiplier read by its
 *    key; the interior-point method finds the same point.
 * 3. A hard equality x₀ = ½ with P = I, q = 0: x = (½, 0).
 * 4. Rows x₀ ≥ 1 and x₀ ≤ 0 together are infeasible.
 * 5. A soft row x ≥ 1 of weight ½ with P = 1, q = 0: below the row the merit is
 *    `½x² + ½(1 − x)`, least at x = ½, and its value there 0.375.
 * 6. The interior-point method holds a variable one hard equality fixes: P = I, q
 *    = (−2, −2), x₀ = 0 and a soft row x₁ ≤ 1 of weight 10. The minimiser is
 *    (0, 1) with x₀ exactly 0, since no step moves a fixed variable, and the
 *    equality's multiplier is 2, the one cancelling x₀ − 2.
 * 7. The interior-point method solves a soft row of weight 10¹² beside a fixed
 *    variable: P = I, q = 0, x₁ = 0 and x₀ + x₁ ≥ 1. The penalty outweighs the
 *    curvature's pull of 1, so x = (1, 0), x₁ exactly 0. The row's growing
 *    stiffness cannot hide the fixed variable's equation.
 * 8. A soft row x ≥ 1 of weight 10¹² alone, P = 1, q = 0, solves to x = 1: the
 *    row's weight residual, read against its own terms, still ends the solve.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines quadratic minimization with hard and soft rows, objective readback and infeasibility.
 * @evidence contracts/development/testing.md#behavioral-verification Solves free, hard inequality, equality, contradictory and penalized fixtures and compares the alternative hard-row solver.
 * @evidence contracts/development/testing.md#independent-expectations Stationarity gives (1, 2) and value −9 before constraints. Projection gives (1, 1) for the hard row and the soft optimum x = 0.5 with value 0.375.
 */
export function test_motions_posture_quadratic_program(): void {
  function band(
    diagonal: readonly number[],
  ): IAutoMovieMotionHumanQuadraticProgram.IProblem["p"] {
    return diagonal.map((d: number): Float64Array => Float64Array.from([d, 0]));
  }
  const free: IAutoMovieMotionHumanQuadraticProgram.IRow = {
    index: [0, 1],
    coef: [1, 1],
    l: -Infinity,
    u: Infinity,
  };

  // 1. Free.
  const plain: IAutoMovieMotionHumanQuadraticProgram.IProblem = {
    n: 2,
    band: 1,
    p: band([2, 4]),
    q: Float64Array.from([-2, -8]),
    rows: [free],
  };
  const unbound: IAutoMovieMotionHumanQuadraticProgram.IState =
    humanQuadraticProgramSolve(plain);
  TestValidator.predicate(
    "the free minimiser and its value",
    nclose(unbound.x[0]!, 1, AGREEMENT) &&
      nclose(unbound.x[1]!, 2, AGREEMENT) &&
      nclose(
        prepareHumanQuadraticValue(plain)(Float64Array.from([1, 2])),
        -9,
        1e-12,
      ),
  );

  // 2. One hard row.
  const capped: IAutoMovieMotionHumanQuadraticProgram.IProblem = {
    n: 2,
    band: 1,
    p: band([1, 1]),
    q: Float64Array.from([-2, -2]),
    rows: [{ key: "cap", index: [0, 1], coef: [1, 1], l: -Infinity, u: 2 }],
  };
  const projected: IAutoMovieMotionHumanQuadraticProgram.IState =
    humanQuadraticProgramSolve(capped);
  const interior: IAutoMovieMotionHumanQuadraticProgram.IState | undefined =
    prepareHumanQuadraticInterior(capped)().state;
  TestValidator.predicate(
    "a hard row projects the minimiser",
    nclose(projected.x[0]!, 1, AGREEMENT) &&
      nclose(projected.x[1]!, 1, AGREEMENT) &&
      humanQuadraticProgramMultipliers(capped, projected).has("cap") &&
      interior !== undefined &&
      nclose(interior.x[0]!, 1, AGREEMENT) &&
      nclose(interior.x[1]!, 1, AGREEMENT),
  );

  // 3. An equality.
  const pinned: IAutoMovieMotionHumanQuadraticProgram.IState =
    humanQuadraticProgramSolve({
      n: 2,
      band: 1,
      p: band([1, 1]),
      q: Float64Array.from([0, 0]),
      rows: [{ index: [0], coef: [1], l: 0.5, u: 0.5 }],
    });
  TestValidator.predicate(
    "an equality holds",
    nclose(pinned.x[0]!, 0.5, AGREEMENT) && nclose(pinned.x[1]!, 0, AGREEMENT),
  );

  // 4. Infeasible rows.
  TestValidator.equals(
    "contradicting rows are infeasible",
    humanQuadraticProgramSolve({
      n: 1,
      band: 0,
      p: [Float64Array.from([1])],
      q: Float64Array.from([0]),
      rows: [
        { index: [0], coef: [1], l: 1, u: Infinity },
        { index: [0], coef: [1], l: -Infinity, u: 0 },
      ],
    }).status,
    "infeasible",
  );

  // 5. A soft row.
  const soft: IAutoMovieMotionHumanQuadraticProgram.IProblem = {
    n: 1,
    band: 0,
    p: [Float64Array.from([1])],
    q: Float64Array.from([0]),
    rows: [{ index: [0], coef: [1], l: 1, u: Infinity, weight: 0.5 }],
  };
  TestValidator.predicate(
    "a soft row trades its penalty against the curvature",
    nclose(humanQuadraticProgramSolve(soft).x[0]!, 0.5, AGREEMENT) &&
      nclose(
        prepareHumanQuadraticValue(soft)(Float64Array.from([0.5])),
        0.375,
        1e-12,
      ),
  );

  // 6. A fixed variable.
  const fixed: IAutoMovieMotionHumanQuadraticProgram.IState | undefined =
    prepareHumanQuadraticInterior({
      n: 2,
      band: 1,
      p: band([1, 1]),
      q: Float64Array.from([-2, -2]),
      rows: [
        { index: [0], coef: [1], l: 0, u: 0 },
        { index: [1], coef: [1], l: -Infinity, u: 1, weight: 10 },
      ],
    })().state;
  TestValidator.predicate(
    "a fixed variable stays on its equation",
    fixed !== undefined &&
      fixed.x[0] === 0 &&
      nclose(fixed.x[1]!, 1, INTERIOR) &&
      nclose(fixed.y[0]!, 2, INTERIOR),
  );

  // 7. A heavy soft row beside a fixed variable.
  const heavy: IAutoMovieMotionHumanQuadraticProgram.IState | undefined =
    prepareHumanQuadraticInterior({
      n: 2,
      band: 1,
      p: band([1, 1]),
      q: Float64Array.from([0, 0]),
      rows: [
        { index: [1], coef: [1], l: 0, u: 0 },
        { index: [0, 1], coef: [1, 1], l: 1, u: Infinity, weight: 1e12 },
      ],
    })().state;
  TestValidator.predicate(
    "a heavy soft row is solved",
    heavy !== undefined && heavy.x[1] === 0 && nclose(heavy.x[0]!, 1, INTERIOR),
  );

  // 8. A heavy soft row alone.
  const steep: IAutoMovieMotionHumanQuadraticProgram.IState | undefined =
    prepareHumanQuadraticInterior({
      n: 1,
      band: 0,
      p: [Float64Array.from([1])],
      q: Float64Array.from([0]),
      rows: [{ index: [0], coef: [1], l: 1, u: Infinity, weight: 1e12 }],
    })().state;
  TestValidator.predicate(
    "a heavy soft row alone is solved",
    steep !== undefined && nclose(steep.x[0]!, 1, INTERIOR),
  );
}

/**
 * Agreement with a closed-form minimiser: OSQP's relative residual tolerance
 * (`HUMAN_QUADRATIC_PROGRAM_TOLERANCE`, 1e-3) on unit-scale data, tightened by
 * the polish of the active rows.
 */
const AGREEMENT: number = 1e-3;

/**
 * Agreement of the interior-point method with a closed form: its accepted
 * relative residual (1e-6) on unit-scale data.
 */
const INTERIOR: number = 1e-6;
