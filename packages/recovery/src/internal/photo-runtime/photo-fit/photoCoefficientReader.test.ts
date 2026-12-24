import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { it } from "vitest";

import { estimatePhotoControls } from "../../../photo/runtime/estimatePhotoControls";
import { loadPhotoControlLayout } from "../../../photo/runtime/loadPhotoControlLayout";
import { BODY_FIT_PIN } from "./BODY_FIT_PIN";
import { photoCoefficientReader } from "./photoCoefficientReader";
import { shareCoefficients } from "./shareCoefficients";
import { trainPhotoModel } from "./tensor/trainPhotoModel";

it("shares an injected reader only while its model source is current", async () => {
  const load = photoCoefficientReader<ArrayBuffer>({
    name: "face-v2.json.gz", bytes: 1,
    sha256: "6e340b9cffb37a989ca544e6bb780a2c78901d3fb33738768511a30617afa01d",
  }, shareCoefficients);
  const names: string[] = [];
  const first = async (name: string): Promise<ArrayBuffer> => {
    names.push(name);
    return new ArrayBuffer(1);
  };
  const second = async (): Promise<ArrayBuffer> => new ArrayBuffer(1);
  const pending = load(first);
  assert.equal(load(first), pending);
  assert.equal((await pending).byteLength, 1);
  assert.notEqual(await load(second), await pending);
  assert.notEqual(await load(first), await pending);
  assert.deepEqual(names, ["face-v2.json.gz", "face-v2.json.gz"]);
});

it("refuses same-size substituted body coefficients before decoding on both paths", async () => {
  const bytes = new ArrayBuffer(BODY_FIT_PIN.bytes);
  const address: string = "data:application/gzip;base64," + Buffer.from(bytes).toString("base64") + "#";
  await assert.rejects(estimatePhotoControls([], address), /do not match/);
  await assert.rejects(estimatePhotoControls([], async (name) => {
    assert.equal(name, BODY_FIT_PIN.name);
    return bytes;
  }), /do not match/);
});

it("estimates another body's controls from a document that describes itself", async () => {
  // One control in metres, read from three views at two levels.
  const controls = [{ name: "girth", minimum: 0.5, maximum: 2 }];
  const model = await trainPhotoModel(
    [new Array<number>(6).fill(0.25), new Array<number>(6).fill(0.75)], [[0.5], [1.5]], controls,
  );
  const bytes: Uint8Array = new Uint8Array(gzipSync(JSON.stringify({
    version: 2, stage: "preview", controls, views: ["front", "left", "back"], levels: [0.3, 0.6],
    penalty: 1, model, errors: [{ views: ["back"], values: [0.1] }],
  })));
  const file = {
    name: "horse.json.gz", bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex"),
  };
  const load = async (name: string): Promise<ArrayBuffer> => {
    assert.equal(name, file.name);
    return new Uint8Array(bytes).buffer;
  };
  assert.deepEqual(await loadPhotoControlLayout(load, file), {
    controls, views: ["front", "left", "back"], levels: [0.3, 0.6],
  });
  const fit = await estimatePhotoControls([null, null, null, null, 0.75, null], load, file);
  assert.ok(fit);
  assert.deepEqual([fit.names, fit.errors], [["girth"], [0.1]]);
  // The mean is one metre. One standardized reading at +1 and two training rows
  // give a slope of (1/2)(2/3).
  assert.ok(Math.abs(fit.controls[0]! - 4 / 3) < 1e-6);
  // The model was never tested on the front view alone.
  assert.equal(await estimatePhotoControls([0.75, 0.75, null, null, null, null], load, file), null);
});
