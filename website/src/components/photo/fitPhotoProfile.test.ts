import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPhotoSilhouette } from "../../recovery/structures/IPhotoSilhouette";
import { fitPhotoProfile } from "./fitPhotoProfile";
import type { IMarks } from "./photoMarks";

// A ten-cell-tall mask. At unit scale the standing span is rows 0 to 8.
function mask(rows: Record<number, string>, scaleX: number = 1, scaleY: number = 1): IPhotoSilhouette {
  const probabilities: Float32Array<ArrayBuffer> = new Float32Array(120);
  for (const [row, cells] of Object.entries(rows))
    probabilities.set(Array.from(cells, Number), Number(row) * 12);
  return { probabilities, width: 12, height: 10, scaleX, scaleY };
}

const marks: IMarks = { levels: { stature: 0, floor: 8 }, spans: {} };

function near(value: number | null, expected: number): void {
  assert.ok(value !== null && Math.abs(value - expected) < 1e-12);
}

test("profile uses the central torso between detached arms and normalizes the two views independently", () => {
  const front: IPhotoSilhouette = mask({ 2: "010011110010", 4: "000011100000" });
  // Original photo rows 5 and 9 land in mask rows 2 and 4 respectively.
  // A two-cell run spans six of the sixteen standing pixels.
  const side: IPhotoSilhouette = mask({ 2: "000001100000" }, 3, 2);
  const result: (number | null)[] = fitPhotoProfile([
    { type: "side", marks: { levels: { stature: 1, floor: 17 }, spans: {} }, silhouette: side },
    { type: "front", marks, silhouette: front },
  ], [0.5, 0.75]);
  near(result[0]!, 0.375);
  near(result[1]!, 0.5);
  assert.equal(result[2], null);
  near(result[3]!, 0.375);
});

test("only observed rows count toward a level's mean, and clipping cannot masquerade as a small width", () => {
  const result: (number | null)[] = fitPhotoProfile([
    { type: "front", marks, silhouette: mask({ 2: "111100001000", 4: "000011000000" }) },
    { type: "front", marks, silhouette: mask({ 2: "001110000000", 4: "000111100000" }) },
    { type: "front", marks, silhouette: mask({ 2: "000100000111" }) },
    { type: "side", marks, silhouette: null },
  ], [0.5, 0.75]);
  near(result[0]!, 0.375);
  near(result[1]!, 0.375);
  assert.equal(result[2], null);
  assert.equal(result[3], null);
});

test("the wider run wins an equal gap around the foreground centre", () => {
  // Columns 1 and 10 bound the extent. Runs at 3 and 8–10 are equally close to 5.5.
  const silhouette: IPhotoSilhouette = mask({ 4: "010100001110" });
  near(fitPhotoProfile([{ type: "front", marks, silhouette }], [0.5])[0]!, 0.375);
});

test("invalid standing spans, unseen levels and point contacts yield no ratio", () => {
  const silhouette: IPhotoSilhouette = mask({ 4: "000011100000", 5: "000011100000" });
  for (const levels of [
    {}, { floor: 8 }, { stature: 0 }, { stature: 4, floor: 4 }, { stature: 8, floor: 0 },
    { stature: -1, floor: 9 }, { stature: 0, floor: 10 }, { stature: 0, floor: Infinity },
  ]) {
    const profile: (number | null)[] = fitPhotoProfile([{ type: "front", marks: { levels, spans: {} }, silhouette }], [0.5]);
    assert.equal(profile[0], null);
  }
  const point: IPhotoSilhouette = mask({});
  point.probabilities[4 * 12 + 6] = 0.5;
  const result: (number | null)[] = fitPhotoProfile([{ type: "front", marks, silhouette: point }], [NaN, -1, 0.5, 2]);
  assert.ok(result.every((width): boolean => width === null));
});
