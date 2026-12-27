import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { test } from "vitest";

import { fitPhotoFace } from "../../../photo/fit/fitPhotoFace";
import type { IPhotoFaceFit } from "../../../photo/fit/IPhotoFaceFit";
import type { IPhotoPartEstimate } from "../../../photo/IPhotoPartEstimate";
import { HM08_FACE_DESIGN } from "../../photo-training/HM08_FACE_DESIGN";
import { HM08_FACE_SITES } from "../../photo-training/HM08_FACE_SITES";
import type { IFaceSample } from "../../photo-training/IFaceSample";
import { sampleFace } from "../../photo-training/sampleFace";
import { evaluateFaceFit } from "../../photo-training/evaluateFaceFit";
import { trainFaceFit } from "../../photo-training/trainFaceFit";
import { createPhotoFace } from "../../test/createPhotoFace";
import { createPhotoHead } from "../../test/createPhotoHead";
import type { IFaceModel } from "./IFaceModel";
import type { IProjection } from "./IProjection";
import { FACE_FIT_FILE } from "./FACE_FIT_FILE";
import { correctFaceSpans, decodeFaceFit } from "./faceModel";
import { loadFaceFit } from "./loadFaceFit";
import { predictFaceFit } from "./predictFaceFit";

const LEFT: string = "face.eyePair.left.palpebralFissureLength";
const RIGHT: string = "face.eyePair.right.palpebralFissureLength";
const LIP: string = "face.mouth.lowerVermilionHeight";

test("the shipped face projection responds to shape independently of scale and roll", async () => {
  const model: IFaceModel = await loadFaceFit(async (name: string): Promise<ArrayBuffer> => {
    const file: string = path.resolve(__dirname, "../../photo-install", name);
    return new Uint8Array(await readFile(file)).buffer;
  });
  // Hold the right eye's projected span fixed while varying the left within
  // the calibrated region. A constant scale correction cannot distinguish them.
  function rightEye(offset: number): number {
    const spans: Record<string, number> = Object.fromEntries(
      model.inputs.map((name: string, i: number): [string, number] => [name, 100 * model.mean[i]!]),
    );
    spans[LEFT]! += 100 * offset * model.scale[model.inputs.indexOf(LEFT)]!;
    const restored: number | null = correctFaceSpans(model, { unit: 100, spans })[RIGHT]!;
    assert.ok(restored !== null && restored > spans[RIGHT]!);
    return restored;
  }
  assert.notEqual(rightEye(0), rightEye(0.05));
  function fit(pixelsPerCentimetre: number, roll: number): IPhotoFaceFit {
    return fitPhotoFace(createPhotoHead(), createPhotoFace({ pixelsPerCentimetre, roll }),
      10 / pixelsPerCentimetre, model);
  }
  const original: IPhotoFaceFit = fit(10, 0);
  const turned: IPhotoFaceFit = fit(20, 15);
  const learned: IPhotoPartEstimate[] = original.estimates.filter(
    (estimate: IPhotoPartEstimate): boolean => estimate.learned === true,
  );
  assert.ok(learned.length > 0);
  for (const { field, value } of learned) {
    const match: IPhotoPartEstimate | undefined = turned.estimates.find(
      (estimate: IPhotoPartEstimate): boolean => estimate.field === field,
    );
    assert.ok(match?.learned && Math.abs(match.value - value) < 1e-9);
  }
});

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
  point(492, 0, 0, 1);
  const sample = sampleFace(vertices, HM08_FACE_SITES);
  // A 3:4:5 triangle at the left eye and a lip midpoint at height three.
  assert.ok(Math.abs(sample.projection.spans[LEFT]! / sample.projection.unit - 0.3) < 1e-12);
  assert.ok(Math.abs(sample.lengths[LEFT]! - 5) < 1e-12);
  assert.ok(Math.abs(sample.lengths[LIP]! - 2) < 1e-12);
  assert.throws(() => sampleFace(new Float64Array(0), HM08_FACE_SITES), /Degenerate/);
  assert.throws(() => sampleFace(vertices.subarray(0, -1), HM08_FACE_SITES), /Degenerate/);
});

// One varying feature predicts a 1/8 or 1/4 loss. The other axes have
// no loss at all and must keep their direct measurements.
function row(high: boolean): IFaceSample {
  const spans: Record<string, number> = Object.fromEntries(
    HM08_FACE_DESIGN.inputs.map((name: string): [string, number] => [name, 0.02]),
  );
  spans[LEFT] = high ? 0.03 : 0.02;
  return { projection: { unit: 0.1, spans }, lengths: { ...spans, [LEFT]: high ? 0.04 : 0.16 / 7 } };
}

function gzip(value: unknown): ArrayBuffer {
  return new Uint8Array(gzipSync(JSON.stringify(value))).buffer;
}

test("select only improved axes, replay held-out predictions and reject incompatible gzip models", async () => {
  const pair = [row(false), row(true)];
  const fit = await trainFaceFit(pair, pair.concat(pair), pair, HM08_FACE_DESIGN);
  assert.deepEqual(fit.model.enabled, [true, false, false, false, false, false]);
  const document = { stage: "preview", ...fit };
  const bytes = gzip(document);
  const model = await decodeFaceFit(bytes, "preview");
  const result = evaluateFaceFit(model, pair);
  assert.ok(result.fitted[0]! < result.average[0]! && result.average[0]! < result.projected[0]!);
  assert.equal(result.applied[1], 0);
  const face: IProjection = row(true).projection;
  // With two standardized rows the ridge penalty shrinks the centered
  // coefficient by 2/3, giving 3/16 + (1/16)(2/3) = 11/48.
  const prediction = correctFaceSpans(model, face);
  assert.ok(Math.abs(prediction[LEFT]! - 0.03 * 48 / 37) < 1e-9);
  assert.equal(prediction[RIGHT], null);
  assert.equal(correctFaceSpans(model, { ...face, spans: { ...face.spans, [LEFT]: 10 } })[LEFT], null);
  // A chord nobody measured leaves the correction out instead of guessing it.
  assert.equal(correctFaceSpans(model, { unit: 0.1, spans: { [LEFT]: 0.03 } })[LEFT], null);
  await assert.rejects(decodeFaceFit(bytes, "release"), /incompatible/);
  for (const broken of [
    { inputs: fit.inputs.slice(1) }, { axes: fit.axes.slice(1) },
    { inputs: fit.inputs.map(() => LEFT) }, { axes: fit.axes.map(() => LEFT) },
  ])
    await assert.rejects(decodeFaceFit(gzip({ ...document, ...broken }), "preview"), /incompatible/);
  for (const broken of [
    { weights: model.weights.slice(1) }, { scale: model.scale.map(() => 0) },
    { maximum: model.maximum.map(() => 1) }, { enabled: model.enabled.map(() => false) },
    // A mean loss above the maximum forces abstention even at the mean input.
    { intercept: [0.5, ...model.intercept.slice(1)] },
  ]) {
    await assert.rejects(decodeFaceFit(gzip({ ...document, model: { ...fit.model, ...broken } }), "preview"), /incompatible/);
  }
});

test("a model with fewer inputs in another order reads and corrects by name", async () => {
  const pair = [row(false), row(true)];
  const design = { inputs: ["face.mouth.width", LEFT], axes: ["face.nose.height", LEFT], penalty: 1 };
  const fit = await trainFaceFit(pair, pair.concat(pair), pair, design);
  const model = await decodeFaceFit(gzip({ stage: "preview", ...fit }), "preview");
  assert.deepEqual(model.axes, design.axes);
  const prediction = correctFaceSpans(model, row(true).projection);
  assert.deepEqual(Object.keys(prediction), design.axes);
  assert.equal(prediction["face.nose.height"], null);
  assert.ok(Math.abs(prediction[LEFT]! - 0.03 * 48 / 37) < 1e-9);
});

test("shared predictions survive reuse of the host buffer and attempted edits to the cached weights", async () => {
  const bytes = new Uint8Array(await readFile(path.resolve(__dirname, "../../photo-install", FACE_FIT_FILE)));
  const expected: IFaceModel = await decodeFaceFit(bytes.buffer, "preview");
  const read = (): Promise<ArrayBuffer> => Promise.resolve(bytes.buffer);
  const pending: Promise<IFaceModel> = loadFaceFit(read);
  queueMicrotask(() => bytes.fill(0));
  const verified: IFaceModel = await pending;
  assert.equal(Reflect.set(verified.weights[0]!, "0", 1), false);
  assert.equal(Reflect.set(verified.enabled, "0", false), false);
  assert.equal(Reflect.set(verified.axes, "0", LIP), false);
  assert.equal(Reflect.set(verified, "weights", []), false);
  assert.deepEqual(await loadFaceFit(read), expected);
});

test("both storage paths reject a changed gzip header and retry with the installed bytes", async () => {
  const original = new Uint8Array(await readFile(path.resolve(__dirname, "../../photo-install", FACE_FIT_FILE)));
  const changed = original.slice();
  changed[5]! ^= 1; // The modification timestamp leaves the decoded coefficients unchanged.
  const expected = await decodeFaceFit(original.buffer, "preview");
  assert.deepEqual(await decodeFaceFit(changed.buffer, "preview"), expected);
  let calls: number = 0;
  async function read(): Promise<ArrayBuffer> {
    return ++calls === 1 ? changed.buffer : original.buffer;
  }
  await assert.rejects(loadFaceFit(read), /do not match/);
  const model = await loadFaceFit(read);
  assert.deepEqual(model, expected);
  assert.equal(await loadFaceFit(read), model);
  assert.equal(calls, 2);
  // The URL fragment keeps the appended model key out of the in-memory response body.
  function address(bytes: Uint8Array): string {
    return "data:application/gzip;base64," + Buffer.from(bytes).toString("base64") + "#";
  }
  await assert.rejects(loadFaceFit(address(changed)), /do not match/);
  assert.deepEqual(await loadFaceFit(address(original)), expected);
});

test("reject stale face coefficients and predict MediaPipe 17 from the v2 HM08 lip target", async () => {
  // The only change is vertex 492. Its two chords lose 0 and 2/5 of their
  // spatial lengths in projection (6 mm flat and a 9:12:15 mm triangle).
  const vertices: Float64Array = new Float64Array(3 * 7205);
  for (const [id, x, z] of [
    [23, -50, 80], [6807, 50, 80], [71, -20, 80], [6855, 20, 80],
    [444, -20, 0], [7204, 20, 0], [132, 0, 80], [5072, 0, 20],
    [492, 0, -6],
  ] as const) vertices.set([x / 1000, 0, z / 1000], 3 * id);
  const pair: IFaceSample[] = [sampleFace(vertices, HM08_FACE_SITES)];
  vertices.set([0, 0.012, -0.009], 3 * 492);
  pair.push(sampleFace(vertices, HM08_FACE_SITES));
  const fit = await trainFaceFit(pair, pair.concat(pair), pair, HM08_FACE_DESIGN);
  const document = { ...fit, stage: "preview" };
  assert.equal(document.version, 2);
  const stale: ArrayBuffer = gzip({ ...document, version: 1 });
  const current: ArrayBuffer = gzip(document);
  await assert.rejects(decodeFaceFit(stale, "preview"), /incompatible/);
  const model = await decodeFaceFit(current, "preview");
  const face = createPhotoFace({
    pixelsPerCentimetre: 10,
    sites: { 33: [-5, 2, 0], 263: [5, 2, 0], 133: [-2, 2, 0], 362: [2, 2, 0] },
  });
  // At the upper row the ridge fit restores a fraction 1/5 + (2/3)(1/5)
  // of the spatial span, so 9 projected pixels represent 13.5 pixels.
  const predicted: number | null | undefined = predictFaceFit(model, face)?.[LIP];
  assert.ok(predicted !== undefined && predicted !== null);
  assert.ok(Math.abs(predicted - 13.5) < 1e-6);
  await assert.rejects(decodeFaceFit(gzip({ ...document, version: 3 }), "preview"), /incompatible/);
});
