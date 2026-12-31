import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRecoveryLeastSquaresModel } from "./IRecoveryLeastSquaresModel";
import type { IRecoveryLeastSquaresStep } from "./IRecoveryLeastSquaresStep";
import { concludeRecoveryModel } from "./concludeRecoveryModel";

/** A model whose step at a damping gains its reciprocal, with the dampings it solved. */
function counted(): { model: IRecoveryLeastSquaresModel<number>; solved: number[] } {
  const solved: number[] = [];
  const solve = (damping: number): IRecoveryLeastSquaresStep<number> => {
    solved.push(damping);
    return { step: damping, length: damping, predicted: 1 / damping };
  };
  return { model: { gradient: 7, solve }, solved };
}

test("an open model hands its probed step to the first solve at that damping only", () => {
  const { model, solved } = counted();
  const open = concludeRecoveryModel(model, 2, 0.25);
  assert.equal(open.gradient, 7);
  assert.deepEqual(solved, [2]);
  // Another damping is solved on its own, then the probed one is given once.
  assert.equal(open.solve(4).step, 4);
  assert.equal(open.solve(2).step, 2);
  assert.deepEqual(solved, [2, 4]);
  assert.equal(open.solve(2).step, 2);
  assert.deepEqual(solved, [2, 4, 2]);
});

test("a gain that does not matter, its bound included, closes the model", () => {
  for (const indifference of [0.5, 1]) {
    const { model, solved } = counted();
    assert.equal(concludeRecoveryModel(model, 2, indifference).gradient, 0);
    assert.deepEqual(solved, [2]);
  }
});
