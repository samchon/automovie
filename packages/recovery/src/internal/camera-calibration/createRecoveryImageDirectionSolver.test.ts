import type { IAutoMovieRecoveryImageDirectionSolverCreation } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryImageDirectionSolver } from "./createRecoveryImageDirectionSolver";

describe("createRecoveryImageDirectionSolver", (): void => {
  test("reports the smallest over the largest singular value", (): void => {
    // diag(2, 1) has singular values 2 and 1.
    assert.equal(createRecoveryImageDirectionSolver([[2, 0], [0, 1]], 0.25).ratio, 0.5);
    // Equal orthogonal columns are perfectly conditioned.
    const equal: number = createRecoveryImageDirectionSolver([[1, 1], [1, -1], [0, 0]], 0.25).ratio;
    assert.ok(Math.abs(equal - 1) <= 4 * Number.EPSILON, "orthogonal columns");
    // [[1, 1], [0, 1]] has singular values φ and 1/φ, a ratio of 1/φ².
    const golden: number = (1 + Math.sqrt(5)) / 2;
    const sheared: number = createRecoveryImageDirectionSolver([[1, 1], [0, 1]], 0.25).ratio;
    assert.ok(Math.abs(sheared - 1 / golden ** 2) <= 8 * Number.EPSILON, "sheared columns");
  });

  test("returns the exact coefficients of consistent values", (): void => {
    const directions: [number, number][] = [[1, 2], [3, -1], [0, 4], [2, 2]];
    const solver: IAutoMovieRecoveryImageDirectionSolverCreation.IResult = createRecoveryImageDirectionSolver(directions, 0.01);
    const values: number[] = directions.map(([a, b]: [number, number]): number => 0.75 * a - 1.5 * b);
    const [x, z]: [number, number] = solver.solve(values);
    assert.ok(Math.abs(x - 0.75) <= 16 * Number.EPSILON && Math.abs(z + 1.5) <= 16 * Number.EPSILON, `${x}, ${z}`);
  });

  test("returns the least-squares solution of inconsistent values", (): void => {
    // With orthogonal columns e1 + e2 and e1 - e2 the normal equations
    // decouple: x = (v0 + v1) / 2 and z = (v0 - v1) / 2, and v2 is unseen.
    const solver: IAutoMovieRecoveryImageDirectionSolverCreation.IResult = createRecoveryImageDirectionSolver(
      [[1, 1], [1, -1], [0, 0]],
      0.01,
    );
    const [x, z]: [number, number] = solver.solve([3, 1, 7]);
    assert.ok(Math.abs(x - 2) <= 8 * Number.EPSILON && Math.abs(z - 1) <= 8 * Number.EPSILON, `${x}, ${z}`);
  });

  test("refuses a zero first column, dependent columns and a short right side", (): void => {
    assert.throws(() => createRecoveryImageDirectionSolver([[0, 1], [0, 2]], 0.01), /first direction column is degenerate/u);
    assert.throws(() => createRecoveryImageDirectionSolver([[1, 2], [2, 4]], 0.01), /do not identify both section axes/u);
    assert.throws(() => createRecoveryImageDirectionSolver([[2, 0], [0, 1]], 0.51), /do not identify both section axes/u, "ratio floor");
    assert.throws(() => createRecoveryImageDirectionSolver([[2, 0], [0, 1]], 0.25).solve([1]), /retain every view/u);
  });
});
