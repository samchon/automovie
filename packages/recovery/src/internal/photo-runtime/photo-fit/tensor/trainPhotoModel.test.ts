import { add, matMul, memory, ready, tidy, type Tensor2D } from "@tensorflow/tfjs-core";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { BODY_FIT_DESCRIPTION } from "../BODY_FIT_DESCRIPTION";
import type { IPhotoFit } from "../IPhotoFit";
import { PHOTO_FIT_LEVELS } from "../PHOTO_FIT_LEVELS";
import { isPhotoModel, predictPhotoModel, trainPhotoModel, type IPhotoModel } from "./index";
import { preparePhotoPredictor } from "./preparePhotoPredictor";
import { solveWeights } from "./solveWeights";

const CONTROLS = BODY_FIT_DESCRIPTION.controls;

/** The packaged layout around freshly trained statistics. */
function packaged(model: IPhotoModel): IPhotoFit {
  const values: number[] = new Array<number>(6).fill(0);
  return {
    ...BODY_FIT_DESCRIPTION, levels: PHOTO_FIT_LEVELS, model,
    errors: [{ views: ["front"], values }, { views: ["front", "side"], values }],
  };
}

/** Four orthogonal observations with one moving column per view. */
function sample(front: number, side: number): number[] {
  const row: number[] = new Array(28).fill(0.2);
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

function match(actual: number[] | null | undefined, expected: number[]): void {
  assert.ok(actual);
  assert.equal(actual.length, expected.length);
  // Eight float32 roundoff units cover projection and bias addition.
  expected.forEach((x: number, i: number): void => {
    assert.ok(Math.abs(actual[i]! - x) <= 8 * 2 ** -24, `control ${i}: ${actual[i]} vs ${x}`);
  });
}

describe("synthetic silhouette regression", () => {
  it("matches the exact float32 TFJS CPU output for complete and masked projections", async () => {
    const profiles = Array.from({ length: 50 }, (_, i) =>
      Array.from({ length: 28 }, (_, j) => 0.1 + ((i + 1) * (j + 3) % 53) / 200));
    const labels = profiles.map((_, i) =>
      Array.from({ length: 6 }, (_, j) => ((i + 2) * (j + 5) % 37) / 37));
    const model = await trainPhotoModel(profiles, labels, CONTROLS);
    const rows = [28, 14, 23].map(n => profiles[17]!.map((x, j) =>
      j < n && (n !== 23 || j % 4 !== 0) ? x * 1.013 : null));
    const actual = await predictPhotoModel(packaged(model), rows);
    rows.forEach((row, i) => {
      const columns = row.flatMap((x, j) => x === null ? [] : [j]);
      const weights = solveWeights(model, columns, BODY_FIT_DESCRIPTION.penalty);
      assert.ok(weights);
      const values = row.flatMap((x, j) => x === null ? [] : [(x - model.mean[j]!) / model.scale[j]!]);
      const expected = tidy(() => add<Tensor2D>(
        matMul([values], weights, false, true), model.intercept,
      ).arraySync()[0]!);
      assert.deepEqual(actual[i], expected.map(x => Math.max(0, Math.min(1, x))));
    });
  });

  it("prepares tested view sets once, leaving partial masks local to a batch", async () => {
    const model: IPhotoModel = await trainPhotoModel(inputs, targets, CONTROLS);
    let solves: number = 0;
    const predict = preparePhotoPredictor(packaged({
      ...model,
      get cross(): number[][] {
        ++solves;
        return model.cross;
      },
    }));
    const front: (number | null)[] = sample(0.3125, 0.3125);
    front.fill(null, 14);
    const partial = front.slice();
    partial[1] = null;
    const paired = sample(0.3125, 0.3125);
    assert.equal(solves, 0);
    await predict([front, paired]);
    assert.equal(solves, 2);
    const rows = await predict([paired, front, partial, partial]);
    assert.equal(solves, 3);
    match(rows[0], [0.6, 0.4, 0.4, 1, 0, 0.5]);
    match(rows[1], [0.6, 0.5, 0.4, 1, 0, 0.5]);
    await predict([partial]);
    assert.equal(solves, 4);
  });

  it("predicts held-out combinations in input order and releases all tensors", async () => {
    await ready();
    const before: number = memory().numTensors;
    const model: unknown = JSON.parse(JSON.stringify(await trainPhotoModel(inputs, targets, CONTROLS)));
    assert.ok(isPhotoModel(model));
    const front: (number | null)[] = sample(0.3125, 0.3125);
    front.fill(null, 14);
    const rows = await predictPhotoModel(packaged(model), [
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
    const paired: number[][] = inputs.map((row: number[]): number[] => sample(row[0]!, row[0]!));
    const model: IPhotoModel = await trainPhotoModel(paired, targets, CONTROLS);
    const front: (number | null)[] = sample(0.375, 0.375);
    front[14] = null;
    const rows = await predictPhotoModel(packaged(model), [sample(0.375, 0.375), front]);
    // Two identical columns split the slope equally and halve its penalty.
    match(rows[0], [0.5 + 2 / 9, 0.5, 0.5 - 2 / 9, 1, 0, 0.5]);
    match(rows[1], [0.7, 0.5, 0.3, 1, 0, 0.5]);
  });

  it("keeps insufficient front coverage and invalid observations unresolved", async () => {
    const model: IPhotoModel = await trainPhotoModel(inputs, targets, CONTROLS);
    const partial: (number | null)[] = sample(0.25, 0.375);
    partial.fill(null, 6, 14);
    const rows = await predictPhotoModel(packaged(model), [
      partial, partial.slice().fill(null, 5, 14), partial.slice().fill(null, 0, 14), [],
      ...[0, -1, Number.MAX_VALUE, Number.MIN_VALUE].map((v: number) => sample(0.25, v)),
    ]);
    match(rows[0], [0.5, 0.5, 0.5, 1, 0, 0.5]);
    assert.ok(rows.slice(1).every((row) => row === null));
    assert.equal(isPhotoModel({ ...model, gram: model.gram.slice(1) }), false);
    assert.equal(isPhotoModel({ ...model, scale: new Array(28).fill(0) }), false);
    assert.equal(isPhotoModel({ ...model, intercept: new Array(6).fill(Number.MAX_VALUE) }), false);
  });

  it("reads more columns than a machine word holds and keeps each control in its own range", async () => {
    // Twenty levels in each of two views, and one control in centimetres.
    const controls = [{ name: "girth", minimum: 40, maximum: 200 }];
    const levels: number[] = Array.from({ length: 20 }, (_, i) => (i + 1) / 21);
    const rows: number[][] = [0.25, 0.75].map((x) => new Array<number>(40).fill(x));
    const model: IPhotoModel = await trainPhotoModel(rows, [[50], [150]], controls);
    const fit: IPhotoFit = {
      controls, views: ["front", "side"], levels, penalty: 2, model,
      errors: [{ views: ["side"], values: [1] }],
    };
    const side: (number | null)[] = rows[1]!.map((x, j) => j < 20 ? null : x);
    // Twenty equal columns over two rows: 100 + 50 * 40 / (40 + 2).
    const [high, low] = await predictPhotoModel(fit, [side, side.map((x) => x === null ? null : 0.01)]);
    assert.ok(high && Math.abs(high[0]! - (100 + 50 * 40 / 42)) < 1e-3);
    assert.deepEqual(low, [40]);
  });

  it("rejects inconsistent or unrepresentable training rows before fitting", async () => {
    await assert.rejects(trainPhotoModel(inputs, targets.slice(1), CONTROLS), /paired/);
    await assert.rejects(trainPhotoModel([[], ...inputs.slice(1)], targets, CONTROLS), /row 0/);
    await assert.rejects(trainPhotoModel([sample(0, 0.5), ...inputs.slice(1)], targets, CONTROLS), /width/);
    await assert.rejects(trainPhotoModel([sample(Number.MAX_VALUE, 0.5), ...inputs.slice(1)], targets, CONTROLS), /width/);
    await assert.rejects(
      trainPhotoModel(inputs, [[1.1, ...targets[0]!.slice(1)], ...targets.slice(1)], CONTROLS), /control/,
    );
  });
});
