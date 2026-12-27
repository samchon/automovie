import type { IAutoMovieInspectionUnderlay } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { placeInspectionUnderlay } from "./placeInspectionUnderlay";

/** A corner underlay whose rectangle spans `across` by `deep` metres. */
function corners(across: number, deep: number): IAutoMovieInspectionUnderlay {
  return {
    kind: "corners",
    name: "plan",
    min: { x: 0, z: 0 },
    max: { x: across, z: deep },
    y: 0,
    opacity: 1,
  };
}

test("a corner rectangle fits an image whose sides were rounded to pixels", (): void => {
  // 1920 by 1080 scaled to 853 pixels across is 479.8 pixels deep.
  for (const scale of [1e-4, 1, 1e4]) {
    const { placement, problem } = placeInspectionUnderlay(
      corners(19.2 * scale, 10.8 * scale),
      { width: 853, height: 480 },
    );
    assert.equal(placement!.depth, 10.8 * scale);
    assert.equal(problem, null);
  }
});

test("an image keeps its shape in a corner rectangle off by more than rounding", (): void => {
  for (const [deep, height, scale] of [
    [10.9, 1080, 1],
    [10.9, 1080, 1e-4],
    [10.9, 1080, 1e4],
    [10.8, 1090, 1],
    [10.7, 1080, 1],
  ] as const) {
    const { placement, problem } = placeInspectionUnderlay(
      corners(19.2 * scale, deep * scale),
      { width: 1920, height },
    );
    assert.ok(Math.abs(placement!.depth / placement!.width - height / 1920) < 1e-12);
    assert.equal(placement!.centre.z, (deep * scale) / 2);
    assert.match(problem!, /"plan" is laid/u);
  }
});

test("an image without pixels is not laid", (): void => {
  const { placement, problem } = placeInspectionUnderlay(corners(2, 1), { width: 0, height: 0 });
  assert.equal(placement, null);
  assert.match(problem!, /"plan" is not laid/u);
});
