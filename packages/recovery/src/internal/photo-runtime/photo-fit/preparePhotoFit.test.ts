import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { it } from "vitest";

import { PHOTO_FIT_LEVELS } from "./PHOTO_FIT_LEVELS";
import { preparePhotoFit } from "./preparePhotoFit";
import { trainPhotoModel } from "./tensor/trainPhotoModel";

it("shares the gzip read, retries a rejected model once and keeps predictions independent", async () => {
  const low = new Array(28).fill(0.125);
  const high = new Array(28).fill(0.375);
  const model = await trainPhotoModel([low, high], [new Array(6).fill(0), new Array(6).fill(1)]);
  let reads = 0;
  const load = preparePhotoFit(async () => {
    const stage = ++reads === 1 ? "release" : "preview";
    const errors = new Array(6).fill(0.1);
    return new Uint8Array(gzipSync(JSON.stringify({
      version: 1, stage, levels: PHOTO_FIT_LEVELS, model, front: errors, paired: errors,
    }))).buffer;
  });
  assert.equal(reads, 0);
  const first = load();
  assert.equal(first, load());
  await assert.rejects(first, /incompatible/);
  const [a, b] = await Promise.all([load(), load()]);
  assert.equal(a, b);
  const [left, right] = await Promise.all([a.predict([low]), b.predict([high])]);
  assert.ok(left[0] && right[0] && left[0][0] < 0.5 && right[0][0] > 0.5);
  assert.equal(await load(), a);
  assert.equal(reads, 2);
});
