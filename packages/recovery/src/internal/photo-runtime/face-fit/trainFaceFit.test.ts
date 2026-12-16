import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { test } from "vitest";

import type { IFaceSample } from "../../photo-training/IFaceSample";
import { sampleFace } from "../../photo-training/sampleFace";
import { evaluateFaceFit } from "../../photo-training/evaluateFaceFit";
import { trainFaceFit } from "../../photo-training/trainFaceFit";
import { correctFaceSpans, decodeFaceFit } from "./faceModel";
import { FACE_AXES, FACE_INPUTS } from "./faceProjection";

test("HM08 labels include depth while the projection sees only the front plane", () => {
  const vertices = new Float64Array(3 * 7205);
  function point(i: number, x: number, y: number, z: number): void {
    vertices.set([x, y, z], 3 * i);
  }
  point(23, -5, 0, 10);
  point(6807, 5, 0, 10);
  point(71, -2, 4, 10);
  point(6855, 2, 4, 10);
  point(444, -3, 0, 3);
  point(7204, 3, 0, 3);
  point(132, 0, 0, 10);
  point(5072, 0, 0, 6);
  point(474, 0, 0, 4);
  point(493, 0, 0, 2);
  point(495, 0, 0, 1);
  const sample = sampleFace(vertices);
  // A 3:4:5 triangle at the left eye and a lip midpoint at height three.
  assert.ok(Math.abs(sample.projection.inputs[0] - 0.3) < 1e-12);
  assert.ok(Math.abs(sample.lengths[0] - 5) < 1e-12);
  assert.ok(Math.abs(sample.lengths[2] - 2) < 1e-12);
  assert.throws(() => sampleFace(new Float64Array(0)), /Degenerate/);
});

// One varying feature predicts a 1/8 or 1/4 loss. The other axes have
// no loss at all and must keep their direct measurements.
function row(high: boolean): IFaceSample {
  const span = high ? 0.03 : 0.02;
  const spans = FACE_INPUTS.map(() => 0.02);
  spans[0] = span;
  const lengths = spans.slice(0, FACE_AXES.length);
  lengths[0] = high ? 0.04 : 0.16 / 7;
  return { projection: { spans, inputs: spans.map(x => x / 0.1) }, lengths };
}

function gzip(value: unknown): ArrayBuffer {
  return new Uint8Array(gzipSync(JSON.stringify(value))).buffer;
}

test("select only improved axes, replay held-out predictions and reject incompatible gzip models", async () => {
  const pair = [row(false), row(true)];
  const fit = await trainFaceFit(pair, pair.concat(pair), pair);
  assert.deepEqual(fit.model.enabled, [true, false, false, false, false, false]);
  const document = { version: 1, stage: "preview", ...fit };
  const bytes = gzip(document);
  const model = await decodeFaceFit(bytes, "preview");
  const result = evaluateFaceFit(model, pair);
  assert.ok(result.fitted[0] < result.average[0] && result.average[0] < result.projected[0]);
  assert.equal(result.applied[1], 0);
  const face = row(true).projection;
  // With two standardized rows the ridge penalty shrinks the centered
  // coefficient by 2/3, giving 3/16 + (1/16)(2/3) = 11/48.
  const prediction = correctFaceSpans(model, face);
  assert.ok(Math.abs(prediction[0]! - 0.03 * 48 / 37) < 1e-9);
  assert.equal(prediction[1], null);
  face.inputs[0] = 100;
  assert.equal(correctFaceSpans(model, face)[0], null);
  await assert.rejects(decodeFaceFit(bytes, "release"), /incompatible/);
  await assert.rejects(decodeFaceFit(gzip({ ...document, axes: [...fit.axes].reverse() }), "preview"), /incompatible/);
  for (const broken of [
    { weights: model.weights.slice(1) }, { scale: model.scale.map(() => 0) },
    { maximum: model.maximum.map(() => 1) }, { enabled: model.enabled.map(() => false) },
  ]) {
    await assert.rejects(decodeFaceFit(gzip({ ...document, model: { ...model, ...broken } }), "preview"), /incompatible/);
  }
});
