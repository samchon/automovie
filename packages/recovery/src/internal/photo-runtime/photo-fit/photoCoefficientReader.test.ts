import assert from "node:assert/strict";
import { it } from "vitest";

import { estimatePhotoControls } from "../../../photo/runtime/estimatePhotoControls";
import { BODY_FIT_PIN } from "./BODY_FIT_PIN";
import { photoCoefficientReader } from "./photoCoefficientReader";
import { shareCoefficients } from "./shareCoefficients";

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
