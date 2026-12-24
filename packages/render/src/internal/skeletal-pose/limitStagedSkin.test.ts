import type { AutoMovieHumanoidBone, IAutoMovieMesh, IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { limitStagedSkin } from "./limitStagedSkin";
import { measureSkinReaches } from "./measureSkinReaches";

function bone(id: AutoMovieHumanoidBone, y: number): IAutoMovieResolvedBone {
  const none = { x: 0, y: 0, z: 0, w: 1 };
  return { bone: id, localRotation: none, worldPosition: { x: 0, y, z: 0 }, worldRotation: none };
}

const REST: readonly IAutoMovieResolvedBone[] = [bone("hips", 0), bone("head", 2)];
/** Two points far from the hips, two near the head, and one on its axis. */
const POSITIONS: readonly number[] = [0.5, 0, 0, 0.25, 0, 0, 0.0125, 2, 0, 0, 2, 0.01, 0, 2, 0];

/** The limits in thousandths of a metre, for folds that may miss 5 mm and a fiftieth of their lever. */
function limits(mesh: object): readonly number[] {
  const whole = { positions: POSITIONS, skin: null, ...mesh } as unknown as IAutoMovieMesh;
  const found: Float64Array = limitStagedSkin(whole, measureSkinReaches(whole, REST), (lever): number => Math.min(0.005, lever / 50));
  return Array.from(found, (value): number => Math.round(value * 1e6) / 1e3);
}

describe("limitStagedSkin", (): void => {
  test("holds the skin of a small region closer than that of a wide one", (): void => {
    const contact = { carriers: ["hips", "head"], regions: [], clearance: 0, pairs: [[0, 1]] };
    // The lever is that of the region, and the last point belongs to none.
    assert.deepEqual(limits({ contact: { ...contact, vertexRegions: [0, 0, 1, 1, -1] } }), [5, 5, 0.25, 0.25, 5]);
  });

  test("lets the smallest joint that carries a point decide", (): void => {
    const skin = { joints: ["hips", "head"], influences: 2, strain: { maximum: 2, radii: [] },
      boneIndices: [0, 1, 0, 1, 1, 0, 1, 0, 1, 0], weights: [1, 0, 1, 0, 1, 0, 1, 0, 0.5, 0.5] };
    assert.deepEqual(limits({ skin }), [5, 5, 0.25, 0.25, 0.25]);
    // Nothing folds without correctives and strain.
    assert.deepEqual(limits({ skin: { ...skin, strain: undefined } }), [5, 5, 5, 5, 5]);
  });
});
