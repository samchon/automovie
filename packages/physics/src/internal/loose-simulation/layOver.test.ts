import type { IAutoMovieRigLooseSheet } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseMatter } from "./ILooseMatter";
import { createMesh } from "./createMesh";
import { layOver } from "./layOver";

/** A level sheet of one square metre with nine points, whose heights are given. */
function level(id: string, first: number, over: readonly string[]): ILooseMatter {
  const triangles: number[] = [];
  for (const corner of [0, 1, 3, 4]) triangles.push(corner, corner + 1, corner + 3, corner + 1, corner + 4, corner + 3);
  const declared: IAutoMovieRigLooseSheet = {
    type: "sheet", id, over, rest: new Float64Array(27), triangles: Uint32Array.from(triangles), thickness: 0.02, density: 1, stretch: 1, shear: 0.4, bend: 0, material: "linen", fixed: [],
  };
  return { index: 0, part: { body: 0, link: null, loose: first / 9 }, declared, materials: [{ id: declared.material, material: null }], first, count: 9, radius: 0.01, mesh: createMesh(declared), rest: declared.rest };
}
function lay(...heights: readonly (readonly number[])[]): Float64Array {
  return Float64Array.from(heights.flatMap((own) => own.flatMap((height, point) => [(point % 3) / 2, height, Math.floor(point / 3) / 2])));
}

test("what lies on another sheet begins outside of it by the thickness of both", (): void => {
  const flat: readonly number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  // The middle of the upper sheet begins below the lower one, and one point beside it too near.
  const places: Float64Array = lay(flat, [0.1, 0.1, 0.1, 0.1, -0.05, 0.004, 0.1, 0.1, 0.1]);
  layOver({ matters: [level("shirt", 0, []), level("coat", 9, ["shirt"])], radii: new Float64Array(18).fill(0.01) }, places);
  assert.ok(Math.abs(places[3 * 13 + 1] - 0.02) < 1e-12, "the middle is lifted");
  assert.deepEqual([...places.subarray(0, 27)], [...lay(flat)], "the lower sheet stays");
  assert.ok(Math.abs(places[3 * 10 + 1] - 0.1) < 1e-12, "what is outside stays");
});

test("three layers stand in their order, whichever is declared first", (): void => {
  const flat: readonly number[] = Array.from({ length: 9 }, () => 0);
  const high: readonly number[] = Array.from({ length: 9 }, (_, point) => (point === 4 ? 0 : 0.03));
  const top: readonly number[] = Array.from({ length: 9 }, (_, point) => (point === 4 ? 0 : 0.06));
  const places: Float64Array = lay(top, high, flat);
  layOver({ matters: [level("coat", 0, ["shirt"]), level("shirt", 9, ["vest"]), level("vest", 18, [])], radii: new Float64Array(27).fill(0.01) }, places);
  const [coat, shirt, vest]: readonly number[] = [4, 13, 22].map((point) => places[3 * point + 1]);
  assert.ok(Math.abs(shirt - vest - 0.02) < 1e-9);
  assert.ok(coat > shirt);
});
