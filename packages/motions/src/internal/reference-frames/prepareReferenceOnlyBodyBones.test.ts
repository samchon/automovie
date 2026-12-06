import type { IAutoMovieResolvedBone, IAutoMovieResolvedBones } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareReferenceOnlyBodyBones } from "./prepareReferenceOnlyBodyBones";

const bone = (y: number): IAutoMovieResolvedBone => ({
  bone: "hips",
  localRotation: { x: 0, y: 0, z: 0, w: 1 },
  worldPosition: { x: 0, y, z: 0 },
  worldRotation: { x: 0, y: 0, z: 0, w: 1 },
});

describe("prepareReferenceOnlyBodyBones", () => {
  test("keeps only the prepared indices, each at its own index, and leaves the rest empty", () => {
    const bones: IAutoMovieResolvedBones = [bone(0), bone(1), bone(2), bone(3)];
    const only: IAutoMovieResolvedBones = prepareReferenceOnlyBodyBones([3, 1])(bones);
    assert.equal(only[1], bones[1]);
    assert.equal(only[3], bones[3]);
    assert.equal(only[0], undefined);
    assert.equal(only[2], undefined);
    assert.equal(only.length, 4);
  });
});
