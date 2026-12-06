import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createSkinPose } from "./createSkinPose";
import type { ISkinPose } from "./ISkinPose";
import { resetSkinPose } from "./resetSkinPose";

describe("resetSkinPose", (): void => {
  test("forgets the skin, the keys, the morphs and the skeleton, and marks the table pending", (): void => {
    const skeleton: THREE.Skeleton = new THREE.Skeleton([]);
    const pose: ISkinPose = createSkinPose({
      geometry: new THREE.BufferGeometry(),
      skeleton,
      morphTargetInfluences: undefined,
      bindMatrix: new THREE.Matrix4(),
      bindMatrixInverse: new THREE.Matrix4(),
      method: "linear",
    });
    const attribute: THREE.BufferAttribute = new THREE.Float32BufferAttribute([0, 0, 0], 3);
    pose.skin = { indices: attribute, indicesVersion: 0, weights: attribute, weightsVersion: 0, used: new Int32Array(0) };
    pose.restPosition = { attribute, version: 0 };
    pose.posePosition = { attribute, version: 0 };
    pose.poseMorphs = [{ attribute, version: 0, weight: 1 }];
    pose.paletteSkeleton = skeleton;
    pose.palettePending = false;
    pose.paletteMethod = "linear";
    const posed: Float32Array = (pose.posed = new Float32Array(3));
    resetSkinPose(pose);
    assert.deepEqual(
      [pose.skin, pose.restPosition, pose.posePosition, pose.poseMorphs, pose.paletteSkeleton, pose.palettePending],
      [null, null, null, [], null, true],
    );
    assert.equal(pose.paletteMethod, "linear");
    assert.equal(pose.posed, posed);
  });
});
