import { memory, ready } from "@tensorflow/tfjs-core";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { isPhotoModel, predictPhotoModel, trainPhotoModel, type IPhotoModel } from "./index";

/** Four orthogonal observations with one moving column per view. */
function sample(front: number, side: number): number[] {
  const row: number[] = Array(28).fill(0.2);
  row[0] = front;
  row[14] = side;
  return row;
}

const inputs: number[][] = [
  sample(0.125, 0.25), sample(0.125, 0.5),
  sample(0.375, 0.25), sample(0.375, 0.5),
];
const targets: number[][] = [
  [0.25, 0.25, 0.75, 1, 0, 0.5], [0.25, 0.75, 0.75, 1, 0, 0.5],
  [0.75, 0.25, 0.25, 1, 0, 0.5], [0.75, 0.75, 0.25, 1, 0, 0.5],
];

function match(actual: number[] | null, expected: number[]): void {
  assert.ok(actual);
  assert.equal(actual.length, expected.length);
  // Eight float32 roundoff units cover projection and bias addition.
  expected.forEach((x: number, i: number): void => {
    assert.ok(Math.abs(actual[i] - x) <= 8 * 2 ** -24, `control ${i}: ${actual[i]} vs ${x}`);
  });
}

describe("synthetic silhouette regression", () => {
  it("predicts held-out combinations in input order and releases all tensors", async () => {
    await ready();
    const before: number = memory().numTensors;
    const model: unknown = JSON.parse(JSON.stringify(await trainPhotoModel(inputs, targets)));
    assert.ok(isPhotoModel(model));
    const front: (number | null)[] = sample(0.3125, 0.3125);
    front.fill(null, 14);
    const rows = await predictPhotoModel(model, [
      sample(0.3125, 0.3125), front, sample(0.1875, 0.4375), sample(0.75, 0.375),
    ]);
    // At half a standard deviation the unpenalized offset is 1/8. With
    // four observations ridge shrinks that to 1/10 on each independent axis.
    match(rows[0], [0.6, 0.4, 0.4, 1, 0, 0.5]);
    match(rows[1], [0.6, 0.5, 0.4, 1, 0, 0.5]);
    match(rows[2], [0.4, 0.6, 0.6, 1, 0, 0.5]);
    match(rows[3], [1, 0.5, 0, 1, 0, 0.5]);
    assert.equal(memory().numTensors, before);
  });

  it("refits when one of two collinear readings disappears", async () => {
    const paired: number[][] = inputs.map((row: number[]): number[] => sample(row[0], row[0]));
    const model: IPhotoModel = await trainPhotoModel(paired, targets);
    const front: (number | null)[] = sample(0.375, 0.375);
    front[14] = null;
    const rows = await predictPhotoModel(model, [sample(0.375, 0.375), front]);
    // Two identical columns split the slope equally and halve its penalty.
    match(rows[0], [0.5 + 2 / 9, 0.5, 0.5 - 2 / 9, 1, 0, 0.5]);
    match(rows[1], [0.7, 0.5, 0.3, 1, 0, 0.5]);
  });

  it("keeps insufficient front coverage and invalid observations unresolved", async () => {
    const model: IPhotoModel = await trainPhotoModel(inputs, targets);
    const partial: (number | null)[] = sample(0.25, 0.375);
    partial.fill(null, 6, 14);
    const rows = await predictPhotoModel(model, [
      partial, partial.slice().fill(null, 5, 14), partial.slice().fill(null, 0, 14), [],
      ...[0, -1, Infinity, NaN, Number.MAX_VALUE, Number.MIN_VALUE].map((v: number) => sample(0.25, v)),
    ]);
    match(rows[0], [0.5, 0.5, 0.5, 1, 0, 0.5]);
    assert.ok(rows.slice(1).every((row) => row === null));
    assert.equal(isPhotoModel({ ...model, gram: model.gram.slice(1) }), false);
    assert.equal(isPhotoModel({ ...model, scale: Array(28).fill(0) }), false);
    assert.equal(isPhotoModel({ ...model, intercept: Array(6).fill(Infinity) }), false);
  });

  it("rejects inconsistent or unrepresentable training rows before fitting", async () => {
    await assert.rejects(trainPhotoModel(inputs, targets.slice(1)), /paired/);
    await assert.rejects(trainPhotoModel([[], ...inputs.slice(1)], targets), /row 0/);
    await assert.rejects(trainPhotoModel([sample(NaN, 0.5), ...inputs.slice(1)], targets), /width/);
    await assert.rejects(trainPhotoModel(inputs, [[1.1, ...targets[0].slice(1)], ...targets.slice(1)]), /control/);
  });
});
