import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanQuadraticSubstitute } from "./prepareHumanQuadraticSubstitute";

test("solves a diagonal factor by dividing by the squared diagonal", () => {
  // U = diag(2, 4) factors A = diag(4, 16); A x = (8, 32) gives x = (2, 2).
  const solve = prepareHumanQuadraticSubstitute({
    n: 2,
    band: 0,
    system: [new Float64Array([2]), new Float64Array([4])],
    forward: new Float64Array(0),
    forwardStart: new Float64Array([0, 0, 0]),
  });
  assert.deepEqual([...solve(new Float64Array([8, 32]))], [2, 2]);
});

test("solves a banded factor by forward then backward substitution", () => {
  // U = [[2, 1], [0, 2]] factors A = U^T U = [[4, 2], [2, 5]]. With x = (1, 1),
  // b = A x = (6, 7): forward y = (3, 2), then backward x = (1, 1).
  const solve = prepareHumanQuadraticSubstitute({
    n: 2,
    band: 1,
    system: [new Float64Array([2, 1]), new Float64Array([2])],
    forward: new Float64Array([1]),
    forwardStart: new Float64Array([0, 0, 1]),
  });
  assert.deepEqual([...solve(new Float64Array([6, 7]))], [1, 1]);
});
