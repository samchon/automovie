import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { admitHumanQuadraticProgram } from "./admitHumanQuadraticProgram";
import { equilibrateHumanQuadraticProgram } from "./equilibrateHumanQuadraticProgram";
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
    const admitted = admitHumanQuadraticProgram(problem, undefined);
    const prepared = equilibrateHumanQuadraticProgram(
      problem,
      admitted,
      new Float64Array(1),
    );
    const solve = prepareHumanQuadraticSolve(prepared.core, 1e-5);
    const e0: number = prepared.core.e[0]!;

    const result = solve(
      problem.rows,
      {
        lo: new Float64Array([-Infinity]),
        hi: new Float64Array([3 * e0]),
        weight: new Float64Array([-1]),
      },
    );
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
    const incAdmitted = admitHumanQuadraticProgram(contradictory, undefined);
    const incPrepared = equilibrateHumanQuadraticProgram(
      contradictory,
      incAdmitted,
      new Float64Array(2),
    );
    const incSolve = prepareHumanQuadraticSolve(incPrepared.core, 1e-5);
    const infeasibleResult = incSolve(contradictory.rows, {
      lo: new Float64Array([2 * incPrepared.core.e[0]!, -Infinity]),
      hi: new Float64Array([Infinity, 1 * incPrepared.core.e[1]!]),
      weight: new Float64Array([-1, -1]),
    });
    assert.equal(infeasibleResult.state.status, "infeasible");

    assert.throws(
      () =>
        solve(
          problem.rows,
          {
            lo: new Float64Array([-Infinity]),
            hi: new Float64Array([3 * e0]),
            weight: new Float64Array([-1]),
          },
          {
            x: new Float64Array(1),
            z: new Float64Array(1),
            y: new Float64Array(1),
            status: "solved",
            residual: { primal: 0, dual: 0 },
          },
        ),
      RangeError,
    );
  });
});
