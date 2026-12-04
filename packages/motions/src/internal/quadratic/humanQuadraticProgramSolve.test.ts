import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../../tooling/test-runner/src/support/unit";
import { humanQuadraticProgramMultipliers } from "./humanQuadraticProgramMultipliers";
import { humanQuadraticProgramSolve } from "./humanQuadraticProgramSolve";
import { prepareHumanQuadraticValue } from "./prepareHumanQuadraticValue";

describe("humanQuadraticProgramSolve", () => {
  test("finds the stationary point of a free quadratic", () => {
    const problem: IAutoMovieMotionHumanQuadraticProgram.IProblem = {
      n: 2,
      band: 0,
      p: [Float64Array.of(2), Float64Array.of(4)],
      q: Float64Array.of(-2, -8),
      rows: [],
    };
    const state = humanQuadraticProgramSolve(problem);
    assert.ok(Math.abs(state.x[0]! - 1) <= TOLERANCE);
    assert.ok(Math.abs(state.x[1]! - 2) <= TOLERANCE);
    assert.equal(prepareHumanQuadraticValue(problem)(Float64Array.of(1, 2)), -9);
  });

  test("projects a minimizer to a hard bound and reports its multiplier", () => {
    const problem: IAutoMovieMotionHumanQuadraticProgram.IProblem = {
      n: 2,
      band: 1,
      p: [Float64Array.of(1, 0), Float64Array.of(1)],
      q: Float64Array.of(-2, -2),
      rows: [{ key: "cap", index: [0, 1], coef: [1, 1], l: -Infinity, u: 2 }],
    };
    const state = humanQuadraticProgramSolve(problem);
    assert.ok(Math.abs(state.x[0]! - 1) <= TOLERANCE);
    assert.ok(Math.abs(state.x[1]! - 1) <= TOLERANCE);
    const cap: number | undefined = humanQuadraticProgramMultipliers(problem, state).get("cap");
    assert.ok(cap !== undefined && Math.abs(cap - 1) <= TOLERANCE);
  });

  test("fixes a variable to a hard equality", () => {
    const state = humanQuadraticProgramSolve({
      n: 2,
      band: 0,
      p: [Float64Array.of(1), Float64Array.of(1)],
      q: Float64Array.of(0, 0),
      rows: [{ index: [0], coef: [1], l: 0.5, u: 0.5 }],
    });
    assert.ok(Math.abs(state.x[0]! - 0.5) <= TOLERANCE);
    assert.ok(Math.abs(state.x[1]!) <= TOLERANCE);
  });

  test("reports incompatible hard bounds as infeasible", () => {
    const state = humanQuadraticProgramSolve({
      n: 1,
      band: 0,
      p: [Float64Array.of(1)],
      q: Float64Array.of(0),
      rows: [
        { index: [0], coef: [1], l: 1, u: Infinity },
        { index: [0], coef: [1], l: -Infinity, u: 0 },
      ],
    });
    assert.equal(state.status, "infeasible");
  });

  test("trades a soft lower bound's penalty against curvature", () => {
    const problem: IAutoMovieMotionHumanQuadraticProgram.IProblem = {
      n: 1,
      band: 0,
      p: [Float64Array.of(1)],
      q: Float64Array.of(0),
      rows: [{ index: [0], coef: [1], l: 1, u: Infinity, weight: 0.5 }],
    };
    // Below the bound the cost is x² / 2 + (1 − x) / 2.
    assert.ok(Math.abs(humanQuadraticProgramSolve(problem).x[0]! - 0.5) <= TOLERANCE);
    assert.equal(prepareHumanQuadraticValue(problem)(Float64Array.of(0.5)), 0.375);
  });
});

const TOLERANCE: number = 1e-3;
