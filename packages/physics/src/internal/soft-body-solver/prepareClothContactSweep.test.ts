import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareIndexedClothSelfContact } from "../soft-body-contact/prepareIndexedClothSelfContact";
import { prepareClothContactSweep } from "./prepareClothContactSweep";

test("only reuse an unchanged cloth sweep that made no correction", () => {
  const project = prepareIndexedClothSelfContact({
    count: 4, triangles: [[0, 1, 2]], edges: [], thickness: 1 / 16, friction: 0,
  })();
  const position: Float64Array = Float64Array.of(-1, -1, 0, 1, -1, 0, 0, 1, 0, 0, 0, 1);
  const predicted: Float64Array = position.slice();
  const inverseMass: Float64Array = Float64Array.of(0, 0, 0, 1);
  let calls: number = 0;
  const sweep = prepareClothContactSweep((moment) => {
    ++calls;
    return project(moment);
  }, { position, predicted, inverseMass });
  sweep();
  sweep();
  assert.equal(calls, 1);
  // A point crosses the centre of a fixed face. Each new prediction
  // must be stopped on the original side at twice the half thickness.
  for (let i: number = 0; i < 2; ++i) {
    predicted[11] = -1;
    sweep();
    assert.equal(predicted[11], 1 / 8);
  }
  inverseMass[3] = 0;
  predicted[11] = -1;
  sweep();
  sweep();
  assert.equal(predicted[11], -1);
  assert.equal(calls, 4);
  // Releasing the anchor changes only the inverse mass.
  inverseMass[3] = 1;
  sweep();
  assert.equal(predicted[11], 1 / 8);
  position[11] = -1;
  predicted[11] = -1;
  sweep();
  // A rewind can change the start without changing the prediction.
  position[11] = 1;
  sweep();
  assert.equal(predicted[11], 1 / 8);
});

test("an interrupted cloth sweep publishes no reusable result", () => {
  const position: Float64Array = new Float64Array(12);
  const predicted: Float64Array = position.slice();
  const inverseMass: Float64Array = new Float64Array(4);
  const error: Error = new Error("no projection");
  let calls: number = 0;
  const sweep = prepareClothContactSweep(() => {
    ++calls;
    if (predicted[0] !== 0) throw error;
    return { faces: 0, edges: 0, swept: 0 };
  }, { position, predicted, inverseMass });
  sweep();
  predicted[0] = 1;
  assert.throws(sweep, error);
  assert.throws(sweep, error);
  predicted[0] = 0;
  sweep();
  sweep();
  assert.equal(calls, 4);
  position[0] = -0;
  sweep();
  assert.equal(calls, 5);
});
