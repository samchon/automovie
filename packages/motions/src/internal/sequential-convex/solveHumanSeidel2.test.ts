import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { solveHumanSeidel2 } from "./solveHumanSeidel2";

describe("solveHumanSeidel2", () => {
  test("picks the box corner maximizing v' x when no linear row is active", () => {
    const solved = solveHumanSeidel2([3, -2], [], [-1, 0], [4, 5]);
    assert.equal(solved.feasible, true);
    if (!solved.feasible) return;
    assert.ok(Math.abs(solved.optvar[0] - 4) < 1e-12);
    assert.ok(Math.abs(solved.optvar[1] - 0) < 1e-12);
  });

  test("finds the exact intersection vertex of two active linear half-planes", () => {
    // Maximize x0 + 2 x1 subject to x0 + x1 <= 4, x0 + 3 x1 <= 6, x >= 0.
    // Active lines intersect at x0 + x1 = 4 and x0 + 3 x1 = 6 => x1 = 1, x0 = 3.
    const solved = solveHumanSeidel2(
      [1, 2],
      [
        [1, 1, -4],
        [1, 3, -6],
      ],
      [0, 0],
      [10, 10],
    );
    assert.equal(solved.feasible, true);
    if (!solved.feasible) return;
    assert.ok(Math.abs(solved.optvar[0] - 3) < 1e-12);
    assert.ok(Math.abs(solved.optvar[1] - 1) < 1e-12);
  });

  test("returns infeasible when linear constraints contradict each other or the box", () => {
    // x0 + x1 <= 1 and -x0 - x1 <= -3 (i.e. x0 + x1 >= 3) have empty intersection.
    const conflict = solveHumanSeidel2(
      [1, 1],
      [
        [1, 1, -1],
        [-1, -1, 3],
      ],
      [-10, -10],
      [10, 10],
    );
    assert.equal(conflict.feasible, false);

    // Explicitly inverted box bounds past tolerance are infeasible.
    assert.equal(solveHumanSeidel2([1, 1], [], [2, 0], [1, 5]).feasible, false);
    assert.equal(solveHumanSeidel2([1, 1], [], [Infinity, 0], [0, 5]).feasible, false);
  });

  test("solves the reduced 1D LP when one variable's bounds cross within tolerance", () => {
    // x0 bounds cross by 1e-12 (within 2 * 1e-10), so x0 is pinned to midpoint 2.
    // Constraint x0 + 2 x1 <= 10 => x1 <= 4. Maximizing x1 gives (2, 4).
    const solved = solveHumanSeidel2(
      [0, 1],
      [[1, 2, -10]],
      [2 + 5e-13, 0],
      [2 - 5e-13, 10],
    );
    assert.equal(solved.feasible, true);
    if (!solved.feasible) return;
    assert.ok(Math.abs(solved.optvar[0] - 2) < 1e-12);
    assert.ok(Math.abs(solved.optvar[1] - 4) < 1e-12);
  });
});
