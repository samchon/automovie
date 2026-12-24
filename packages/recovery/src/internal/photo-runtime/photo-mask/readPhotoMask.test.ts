import assert from "node:assert/strict";
import { test } from "vitest";

import { projectedHairSpan } from "../photo-hair/projectedHairSpan";
import { measurePhotoMask } from "./measurePhotoMask";
import { readPhotoMask } from "./readPhotoMask";

test("a single highlight and transparent pixels do not dominate the visible swatch", () => {
  const data = new Uint8ClampedArray(4 * 25);
  const mask = new Uint8Array(25);
  data.set([1, 2, 3, 255], 0);
  data.set([255, 255, 255, 255], 4 * 6);
  data.set([32, 61, 18, 255], 4 * 8);
  data.set([41, 51, 12, 255], 4 * 17);
  data.set([2, 2, 2, 254], 4 * 24);
  for (const i of [6, 8, 17, 24]) mask[i] = 1;
  const result = readPhotoMask({ data, width: 5, height: 5 }, mask);
  assert.ok(result);
  assert.equal(result.count, 3);
  assert.deepEqual([...result.pixel], [41, 61, 18, 255]);
  // The middle three rows of a five-row mask cover 60% of a 1 m field.
  assert.equal(projectedHairSpan(result, 2000, 5, 0.5), 600);
  // Columns 1 to 3 and rows 1 to 3 of 5 mm pixels.
  assert.deepEqual(measurePhotoMask(result, 5), { width: 15, height: 15 });
  assert.equal(projectedHairSpan(result, 2000, 5), 1200);
  for (const scale of [0, -1, NaN, Infinity, Number.MAX_VALUE])
    assert.equal(projectedHairSpan(result, 2000, 5, scale), null);
});

test("an incomplete mask still yields a color but cannot measure the visible extent", () => {
  const data = new Uint8ClampedArray(4 * 9).fill(255);
  data.set([0, 1, 5, 255], 4 * 4);
  for (const edge of [1, 3, 5, 7]) {
    const mask = new Uint8Array(9);
    mask[edge] = 1;
    mask[4] = 1;
    const result = readPhotoMask({ data, width: 3, height: 3 }, mask);
    assert.ok(result);
    assert.equal(projectedHairSpan(result, 3, 3), null);
    assert.equal(measurePhotoMask(result, 1), null);
    assert.deepEqual([...result.pixel], [128, 128, 130, 255]);
  }
});

test("an empty mask offers no color and the image and mask must align", () => {
  const photo = { width: 1, height: 1, data: new Uint8ClampedArray([10, 20, 30, 255]) };
  assert.equal(readPhotoMask(photo, new Uint8Array(1)), null);
  assert.throws(() => readPhotoMask(photo, new Uint8Array(2)), /dimensions/);
  assert.throws(() => readPhotoMask({ ...photo, width: 2 }, new Uint8Array(2)), /dimensions/);
});
