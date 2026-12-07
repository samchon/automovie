import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import { humanQuadraticPreparationScaled } from "./humanQuadraticPreparationScaled";
import { prepareHumanQuadraticSolve } from "./prepareHumanQuadraticSolve";

describe("prepareHumanQuadraticSolve", () => {
  test("converges to the analytical KKT optimum on an active-constraint 2D QP, certifies primal infeasibility, and rejects bad warm starts", () => {
    // min 0.5 * (x0^2 + 4 * x1^2) - 2 * x0 - 8 * x1  s.t.  x0 + x1 <= 3.
    // KKT: x0 + y = 2, 4 * x1 + y = 8, x0 + x1 = 3 => y = 0.8, x0 = 1.2, x1 = 1.8.
    const problem: IAutoMovieMotionHumanQuadraticProgram.IProblem = {
      n: 2,
      band: 1,
      p: [new Float64Array([1, 0]), new Float64Array([4])],
      q: new Float64Array([-2, -8]),
      rows: [{ index: [0, 1], coef: [1, 1], l: -Infinity, u: 3 }],
    };
    const { scaled } = humanQuadraticPreparationScaled(problem);
    const solve = prepareHumanQuadraticSolve(scaled, 1e-5);

    const result = solve(problem.rows, scaled);
    assert.ok(result.state.status === "solved" || result.state.status === "polished");
    assert.ok(Math.abs(result.state.x[0]! - 1.2) <= 2e-3);
    assert.ok(Math.abs(result.state.x[1]! - 1.8) <= 2e-3);
    assert.ok(Math.abs(result.state.y[0]! - 0.8) <= 5e-3);

    // Contradictory hard rows: x0 >= 2 and x0 <= 1.
    const contradictory: IAutoMovieMotionHumanQuadraticProgram.IProblem = {
      n: 1,
      band: 0,
      p: [new Float64Array([1])],
      q: new Float64Array([0]),
      rows: [
        { index: [0], coef: [1], l: 2, u: Infinity },
        { index: [0], coef: [1], l: -Infinity, u: 1 },
      ],
    };
    const { scaled: incScaled } = humanQuadraticPreparationScaled(contradictory);
    const incSolve = prepareHumanQuadraticSolve(incScaled, 1e-5);
    const infeasibleResult = incSolve(contradictory.rows, incScaled);
    assert.equal(infeasibleResult.state.status, "infeasible");

    assert.throws(
      () =>
        solve(problem.rows, scaled, {
          x: new Float64Array(1),
          z: new Float64Array(1),
          y: new Float64Array(1),
          status: "solved",
          residual: { primal: 0, dual: 0 },
        }),
      RangeError,
    );
  });
});
