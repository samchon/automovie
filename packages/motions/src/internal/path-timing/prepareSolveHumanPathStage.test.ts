import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareSolveHumanPathStage } from "./prepareSolveHumanPathStage";
import { solveHumanPathStages } from "./solveHumanPathStages";

describe("prepareSolveHumanPathStage", () => {
  test("solves the 2D stage LP subject to x_{i+1} = x_i + 2 * delta * u_i and reports infeasibility when unreachable", () => {
    // q'(s) = 1, q''(s) = 0, delta = 0.5 => 2 * delta = 1, so x_next = x + u with u in [-4, 4].
    const stages = solveHumanPathStages({
      path: {
        gridpoints: [0, 0.5],
        first: [[1], [1]],
        second: [[0], [0]],
      },
      velocities: [],
      accelerations: [{ lower: [-4], upper: [4] }],
      start: 0,
      end: 0,
    });
    const solve = prepareSolveHumanPathStage(stages[0]!);

    // Minimise -x (maximise x) on x in [0, 9] subject to x + u in [0, 2] with u >= -4 => x <= 6.
    const maximal = solve([0, -1], [0, 9], [0, 2]);
    assert.equal(maximal.feasible, true);
    if (maximal.feasible) {
      assert.ok(Math.abs(maximal.optvar[1] - 6) <= 1e-9);
      assert.ok(Math.abs(maximal.optvar[0] - -4) <= 1e-9);
    }

    // Minimise +x on x in [0, 9] subject to x + u in [5, 9] with u <= 4 => x >= 1.
    const minimal = solve([0, 1], [0, 9], [5, 9]);
    assert.equal(minimal.feasible, true);
    if (minimal.feasible) {
      assert.ok(Math.abs(minimal.optvar[1] - 1) <= 1e-9);
      assert.ok(Math.abs(minimal.optvar[0] - 4) <= 1e-9);
    }

    // x in [7, 9] cannot reach x_next in [0, 1] when u >= -4.
    const impossible = solve([0, 1], [7, 9], [0, 1]);
    assert.equal(impossible.feasible, false);
  });
});
