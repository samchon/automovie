import type { AutoMovieHumanoidBone, IAutoMovieMesh, IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { listStagedFolds } from "./listStagedFolds";
import { measureSkinReaches } from "./measureSkinReaches";

function bone(id: AutoMovieHumanoidBone, y: number): IAutoMovieResolvedBone {
  const none = { x: 0, y: 0, z: 0, w: 1 };
  return { bone: id, localRotation: none, worldPosition: { x: 0, y, z: 0 }, worldRotation: none };
}

/** Three bones above each other. The neck has no link of its own and rides the spine. */
const REST: readonly IAutoMovieResolvedBone[] = [bone("hips", 0), bone("spine", 1), bone("neck", 2)];
const LINKS: Readonly<Record<string, number>> = { hips: 0, spine: 1, neck: 1 };
/** One point for each bone, 0.25 m, 0.5 m and 0.75 m from it. */
const POSITIONS: readonly number[] = [0.25, 0, 0, 0, 1.5, 0, 0, 2, 0.75];

function folds(mesh: object): ReturnType<typeof listStagedFolds> {
  const whole = { positions: POSITIONS, skin: null, ...mesh } as unknown as IAutoMovieMesh;
  return listStagedFolds(whole, measureSkinReaches(whole, REST), (id): number => LINKS[id]!, (link): number => link - 1);
}

describe("listStagedFolds", (): void => {
  test("sees a contact from both sides, each with the reach of the other", (): void => {
    const contact = { carriers: ["hips", "spine", "neck"], vertexRegions: [0, 1, 2], regions: [], clearance: 0 };
    assert.deepEqual(folds({ contact: { ...contact, pairs: [[0, 1]] } }), [{ from: 0, to: 1, radius: 0.5 }, { from: 1, to: 0, radius: 0.25 }]);
    // Two regions on one link have the greater reach, and never fold against each other.
    assert.deepEqual(folds({ contact: { ...contact, pairs: [[0, 1], [0, 2], [1, 2]] } }), [{ from: 0, to: 1, radius: 0.75 }, { from: 1, to: 0, radius: 0.25 }]);
  });

  test("follows every joint of a skin with correctives or strain, and none without", (): void => {
    const skin = { joints: ["hips", "spine", "neck"], influences: 2, boneIndices: [0, 1, 1, 2, 2, 0], weights: [1, 0, 1, 0, 1, 0] };
    assert.deepEqual(folds({ skin }), []);
    assert.deepEqual(folds({ skin: { ...skin, strain: { maximum: 2, radii: [] } } }), [{ from: 0, to: 1, radius: 0.75 }]);
    assert.deepEqual(folds({}), []);
  });
});
