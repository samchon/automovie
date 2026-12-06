import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solveHumanSeidel1 } from "./solveHumanSeidel1";

/*
 * Each row [a, b] keeps a * x + b <= 0. The rows [1, -2] and [-1, -1] bound x
 * to [-1, 2]: the expectations are those interval ends and their midpoint.
 */
const BOUNDED: readonly [number, number][] = [
  [1, -2],
  [-1, -1],
];

test("a positive objective takes the upper end of the interval", () => {
  assert.deepEqual(solveHumanSeidel1([1, 0], BOUNDED), {
    feasible: true,
    optvar: 2,
  });
});

test("a negative objective takes the lower end of the interval", () => {
  assert.deepEqual(solveHumanSeidel1([-1, 0], BOUNDED), {
    feasible: true,
    optvar: -1,
  });
});

test("a zero objective takes the midpoint of a bounded interval", () => {
  assert.deepEqual(solveHumanSeidel1([0, 0], BOUNDED), {
    feasible: true,
    optvar: 0.5,
  });
});

test("a zero objective takes the only finite end of a half-line", () => {
  assert.deepEqual(solveHumanSeidel1([0, 0], [[-1, -1]]), {
    feasible: true,
    optvar: -1,
  });
  assert.deepEqual(solveHumanSeidel1([0, 0], [[1, -2]]), {
    feasible: true,
    optvar: 2,
  });
});

test("disjoint bounds are infeasible", () => {
  // x <= 0 and x >= 1.
  assert.deepEqual(
    solveHumanSeidel1([1, 0], [
      [1, 0],
      [-1, 1],
    ]),
    { feasible: false },
  );
});

test("a row without x is skipped when it holds and infeasible when it fails", () => {
  // 0 * x - 1 <= 0 always holds; 0 * x + 1 <= 0 never does.
  assert.deepEqual(solveHumanSeidel1([1, 0], [[0, -1], ...BOUNDED]), {
    feasible: true,
    optvar: 2,
  });
  assert.deepEqual(solveHumanSeidel1([1, 0], [[0, 1], ...BOUNDED]), {
    feasible: false,
  });
});

test("bounds crossing by less than twice the absolute tolerance are widened to meet", () => {
  // x <= 1 and x >= 1 + 1e-13: crossed by one absolute tolerance.
  const solved = solveHumanSeidel1([0, 0], [
    [1, -1],
    [-1, 1 + 1e-13],
  ]);
  assert.equal(solved.feasible, true);
});
