import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { it } from "vitest";

import { BODY_FIT_DESCRIPTION } from "./BODY_FIT_DESCRIPTION";
import { PHOTO_FIT_LEVELS } from "./PHOTO_FIT_LEVELS";
import { preparePhotoFit } from "./preparePhotoFit";
import { readPhotoFit } from "./readPhotoFit";
import { trainPhotoModel } from "./tensor/trainPhotoModel";

const low: number[] = new Array<number>(28).fill(0.125);
const high: number[] = new Array<number>(28).fill(0.375);

async function published(stage: string) {
  const model = await trainPhotoModel(
    [low, high], [new Array<number>(6).fill(0), new Array<number>(6).fill(1)], BODY_FIT_DESCRIPTION.controls,
  );
  const errors: number[] = new Array<number>(6).fill(0.1);
  return { version: 1, stage, levels: PHOTO_FIT_LEVELS, model, front: errors, paired: errors };
}

it("shares the gzip read, retries a rejected model once and keeps predictions independent", async () => {
  let reads: number = 0;
  const load = preparePhotoFit(async () => {
    const stage: string = ++reads === 1 ? "release" : "preview";
    return new Uint8Array(gzipSync(JSON.stringify(await published(stage)))).buffer;
  }, BODY_FIT_DESCRIPTION);
  assert.equal(reads, 0);
  const first = load();
  assert.equal(first, load());
  await assert.rejects(first, /incompatible/);
  const [a, b] = await Promise.all([load(), load()]);
  assert.equal(a, b);
  const [left, right] = await Promise.all([a.predict([low]), b.predict([high])]);
  assert.ok(left[0] && right[0] && left[0][0]! < 0.5 && right[0][0]! > 0.5);
  assert.equal(await load(), a);
  assert.equal(reads, 2);
});

it("reads the first document only with its description and every other one from itself", async () => {
  const first = await published("preview");
  const fit = readPhotoFit(first, "preview", BODY_FIT_DESCRIPTION);
  assert.throws(() => readPhotoFit(first, "preview"), /incompatible/);
  const second = { version: 2, stage: "preview", ...fit };
  assert.deepEqual(readPhotoFit(second, "preview"), fit);
  for (const broken of [
    { penalty: 0 }, { views: ["front"] }, { views: ["front", "front"] },
    { levels: PHOTO_FIT_LEVELS.slice(1) }, { levels: PHOTO_FIT_LEVELS.slice().reverse() },
    { controls: fit.controls.slice(1) }, { errors: [] },
    { errors: [{ views: ["back"], values: first.front }] },
    { controls: fit.controls.map((row) => ({ ...row, minimum: 1 })) },
  ])
    assert.throws(() => readPhotoFit({ ...second, ...broken }, "preview"), /incompatible/);
});
