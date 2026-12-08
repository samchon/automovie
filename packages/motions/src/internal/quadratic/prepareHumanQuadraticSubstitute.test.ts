import assert from "node:assert/strict";
import { test } from "vitest";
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

test("writes bit-identically into reusable `into` buffers for diagonal and banded factors without state leakage", () => {
  // Diagonal factor (band = 0).
  const diagSolve = prepareHumanQuadraticSubstitute({
    n: 3,
    band: 0,
    system: [new Float64Array([2]), new Float64Array([4]), new Float64Array([0.5])],
    forward: new Float64Array(0),
    forwardStart: new Float64Array([0, 0, 0, 0]),
  });
  const diagInto: Float64Array = new Float64Array(3);
  const diagB = new Float64Array([8, -0, 3]);
  const diagFresh = diagSolve(diagB);
  diagSolve(new Float64Array([Number.NaN, 1e100, -Infinity]), diagInto);
  const diagReused = diagSolve(diagB, diagInto);
  assert.equal(diagReused, diagInto);
  for (let i: number = 0; i < 3; ++i)
    assert.ok(Object.is(diagReused[i], diagFresh[i]), `diag[${i}]`);

  // Banded factor (band = 2) and snapshot isolation of forwardStart.
  const forwardStart = new Float64Array([0, 0, 1, 3]);
  const bandedSolve = prepareHumanQuadraticSubstitute({
    n: 3,
    band: 2,
    system: [
      new Float64Array([2, 1, -0.5]),
      new Float64Array([2, 0.5]),
      new Float64Array([2]),
    ],
    forward: new Float64Array([1, -0.5, 0.5]),
    forwardStart,
  });
  // Mutating the caller's forwardStart after preparation must not affect the solver.
  forwardStart.fill(99);
  const bandB = new Float64Array([5.5, 7.25, -0.25]);
  const bandFresh = bandedSolve(bandB);
  const bandInto: Float64Array = new Float64Array(3);
  bandedSolve(new Float64Array([Number.NaN, Infinity, -1e50]), bandInto);
  const bandReused = bandedSolve(bandB, bandInto);
  assert.equal(bandReused, bandInto);
  for (let i: number = 0; i < 3; ++i)
    assert.ok(Object.is(bandReused[i], bandFresh[i]), `band[${i}]`);
});
