import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { humanQuadraticProgramMultipliers } from "./humanQuadraticProgramMultipliers";
import { humanQuadraticProgramSolve } from "./humanQuadraticProgramSolve";
import {
  prepareHumanQuadraticInterior,
} from "./prepareHumanQuadraticInterior";
import { prepareHumanQuadraticValue } from "./prepareHumanQuadraticValue";
import { nclose } from "../../../../../test/src/features/internal/nclose";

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
  assert.ok(
    nclose(unbound.x[0]!, 1, AGREEMENT) &&
    nclose(unbound.x[1]!, 2, AGREEMENT) &&
    nclose(prepareHumanQuadraticValue(plain)(Float64Array.from([1, 2])), -9, 1e-12),
    "the free minimiser and its value",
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
  assert.ok(
    nclose(projected.x[0]!, 1, AGREEMENT) &&
    nclose(projected.x[1]!, 1, AGREEMENT) &&
    humanQuadraticProgramMultipliers(capped, projected).has("cap") &&
    interior !== undefined &&
    nclose(interior.x[0]!, 1, AGREEMENT) &&
    nclose(interior.x[1]!, 1, AGREEMENT),
    "a hard row projects the minimiser",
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
  assert.ok(
    nclose(pinned.x[0]!, 0.5, AGREEMENT) && nclose(pinned.x[1]!, 0, AGREEMENT),
    "an equality holds",
  );

  // 4. Infeasible rows.
  assert.deepEqual(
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
    "contradicting rows are infeasible",
  );

  // 5. A soft row.
  const soft: IAutoMovieMotionHumanQuadraticProgram.IProblem = {
    n: 1,
    band: 0,
    p: [Float64Array.from([1])],
    q: Float64Array.from([0]),
    rows: [{ index: [0], coef: [1], l: 1, u: Infinity, weight: 0.5 }],
  };
  assert.ok(
    nclose(humanQuadraticProgramSolve(soft).x[0]!, 0.5, AGREEMENT) &&
    nclose(prepareHumanQuadraticValue(soft)(Float64Array.from([0.5])), 0.375, 1e-12),
    "a soft row trades its penalty against the curvature",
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
  assert.ok(
    fixed !== undefined &&
    fixed.x[0] === 0 &&
    nclose(fixed.x[1]!, 1, INTERIOR) &&
    nclose(fixed.y[0]!, 2, INTERIOR),
    "a fixed variable stays on its equation",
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
  assert.ok(
    heavy !== undefined && heavy.x[1] === 0 && nclose(heavy.x[0]!, 1, INTERIOR),
    "a heavy soft row is solved",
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
  assert.ok(
    steep !== undefined && nclose(steep.x[0]!, 1, INTERIOR),
    "a heavy soft row alone is solved",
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
