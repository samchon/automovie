import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "vitest";

import type { IPhotoPartEstimate } from "../../../photo/IPhotoPartEstimate";
import { AutoMovieRecoveryPhotoCoefficients } from "../../../photo/AutoMovieRecoveryPhotoCoefficients";
import type { IPhotoFaceFit } from "../../../photo/fit/IPhotoFaceFit";
import { fitPhotoFace } from "../../../photo/fit/fitPhotoFace";
import { createPhotoFace } from "../../test/createPhotoFace";
import { createPhotoHead } from "../../test/createPhotoHead";
import { FACE_FIT_FILE } from "./FACE_FIT_FILE";
import type { IFaceModel } from "./IFaceModel";
import { correctFaceSpans, decodeFaceFit } from "./faceModel";
import { loadFaceFit } from "./loadFaceFit";

const LEFT: string = "face.eyePair.left.palpebralFissureLength";
const RIGHT: string = "face.eyePair.right.palpebralFissureLength";
const LIP: string = "face.mouth.lowerVermilionHeight";
const INSTALL_DIR: string = path.resolve(__dirname, "../../../../scripts/photo-install");

test("the shipped face projection responds to shape independently of scale and roll", async () => {
  const model: IFaceModel = await loadFaceFit(async (name: string): Promise<ArrayBuffer> => {
    const file: string = path.join(INSTALL_DIR, name);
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

test("shared predictions survive reuse of the host buffer and attempted edits to the cached weights", async () => {
  const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(await readFile(path.join(INSTALL_DIR, FACE_FIT_FILE)));
  const expected: IFaceModel = await decodeFaceFit(bytes.buffer, "preview");
  const read = (): Promise<ArrayBuffer> => Promise.resolve(bytes.buffer);
  const store = new AutoMovieRecoveryPhotoCoefficients();
  try {
    const pending: Promise<IFaceModel> = store.loadFaceFit(read);
    queueMicrotask(() => bytes.fill(0));
    const verified: IFaceModel = await pending;
    assert.equal(Reflect.set(verified.weights[0]!, "0", 1), false);
    assert.equal(Reflect.set(verified.enabled, "0", false), false);
    assert.equal(Reflect.set(verified.axes, "0", LIP), false);
    assert.equal(Reflect.set(verified, "weights", []), false);
    assert.deepEqual(await store.loadFaceFit(read), expected);
  } finally {
    store.close();
  }
});

test("both storage paths reject a changed gzip header and retry with the installed bytes", async () => {
  const original: Uint8Array<ArrayBuffer> = new Uint8Array(await readFile(path.join(INSTALL_DIR, FACE_FIT_FILE)));
  const changed: Uint8Array<ArrayBuffer> = original.slice();
  changed[5]! ^= 1; // The modification timestamp leaves the decoded coefficients unchanged.
  const expected: IFaceModel = await decodeFaceFit(original.buffer, "preview");
  assert.deepEqual(await decodeFaceFit(changed.buffer, "preview"), expected);
  let calls: number = 0;
  async function read(): Promise<ArrayBuffer> {
    return ++calls === 1 ? changed.buffer : original.buffer;
  }
  const storeA = new AutoMovieRecoveryPhotoCoefficients();
  const storeB = new AutoMovieRecoveryPhotoCoefficients();
  try {
    await assert.rejects(storeA.loadFaceFit(read), /do not match/);
    const model: IFaceModel = await storeA.loadFaceFit(read);
    assert.deepEqual(model, expected);
    assert.equal(await storeA.loadFaceFit(read), model);
    assert.equal(calls, 2);

    // Independent owner storeB does not share state with storeA.
    let callsB: number = 0;
    const readB = async (): Promise<ArrayBuffer> => {
      ++callsB;
      return original.buffer;
    };
    const modelB: IFaceModel = await storeB.loadFaceFit(readB);
    assert.deepEqual(modelB, expected);
    assert.equal(callsB, 1);
    assert.equal(await storeA.loadFaceFit(read), model);
    assert.equal(calls, 2);

    // Explicit close() releases storeA so the next read loads fresh.
    storeA.close();
    const afterClose: IFaceModel = await storeA.loadFaceFit(read);
    assert.deepEqual(afterClose, expected);
    assert.notEqual(afterClose, model);
    assert.equal(calls, 3);
    assert.equal(await storeB.loadFaceFit(readB), modelB);
    assert.equal(callsB, 1);

    // Stateless loadFaceFit retains no module cache across calls.
    let statelessCalls: number = 0;
    const statelessRead = async (): Promise<ArrayBuffer> => {
      ++statelessCalls;
      return original.buffer;
    };
    assert.deepEqual(await loadFaceFit(statelessRead), expected);
    assert.deepEqual(await loadFaceFit(statelessRead), expected);
    assert.equal(statelessCalls, 2);

    // The URL fragment keeps the appended model key out of the in-memory response body.
    function address(bytes: Uint8Array): string {
      return "data:application/gzip;base64," + Buffer.from(bytes).toString("base64") + "#";
    }
    await assert.rejects(loadFaceFit(address(changed)), /do not match/);
    assert.deepEqual(await loadFaceFit(address(original)), expected);
  } finally {
    storeA.close();
    storeB.close();
  }
});
