import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createSkinPose } from "./createSkinPose";
import type { ISkinPose } from "./ISkinPose";
import { refreshSkinPosePalette } from "./refreshSkinPosePalette";
import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";

interface IRigged {
  pose: ISkinPose;
  /** The third bone, 2 m along x, which skins slot 2. */
  last: THREE.Bone;
}

function rigged(): IRigged {
  const last: THREE.Bone = new THREE.Bone();
  const bones: THREE.Bone[] = [new THREE.Bone(), new THREE.Bone(), last];
  for (const [i, bone] of bones.entries()) {
    bone.position.set(i, 0, 0);
    bone.updateMatrixWorld(true);
  }
  const pose: ISkinPose = createSkinPose({
    geometry: new THREE.BufferGeometry(),
    skeleton: new THREE.Skeleton(bones, bones.map((): THREE.Matrix4 => new THREE.Matrix4())),
    morphTargetInfluences: undefined,
    bindMatrix: new THREE.Matrix4(),
    bindMatrixInverse: new THREE.Matrix4(),
    method: "linear",
  });
  return { pose, last };
}

/** The translation x of slot `slot`'s K_j in the joint table. */
function jointX(pose: ISkinPose, slot: number): number | undefined {
  return pose.palette[slot * SKIN_JOINT_STRIDE + 12];
}

describe("refreshSkinPosePalette", (): void => {
  test("sizes the table to the skeleton and writes only the weighted joints", (): void => {
    const { pose } = rigged();
    refreshSkinPosePalette(pose, Int32Array.of(2));
    assert.equal(pose.palette.length, 3 * SKIN_JOINT_STRIDE);
    assert.equal(pose.matrices.length, (2 + 2) * 16);
    assert.equal(pose.palette[2 * SKIN_JOINT_STRIDE + 15], 1);
    assert.equal(pose.palette[0 * SKIN_JOINT_STRIDE + 15], 0);
    assert.deepEqual([pose.paletteMethod, pose.paletteSkeleton, pose.palettePending], ["linear", pose.mesh.skeleton, false]);
  });

  test("rewrites a joint whose bone moved and drops the pose and the sphere, and leaves a still pose alone", (): void => {
    const { pose, last } = rigged();
    refreshSkinPosePalette(pose, Int32Array.of(1, 2));
    pose.posePosition = { attribute: new THREE.Float32BufferAttribute([0, 0, 0], 3), version: 0 };
    pose.enclosure = true;
    refreshSkinPosePalette(pose, Int32Array.of(1, 2));
    assert.notEqual(pose.posePosition, null);
    assert.equal(pose.enclosure, true);
    last.position.x = 5;
    last.updateMatrixWorld(true);
    refreshSkinPosePalette(pose, Int32Array.of(1, 2));
    assert.equal(jointX(pose, 2), 5);
    assert.deepEqual([pose.posePosition, pose.enclosure], [null, undefined]);
  });

  test("rewrites every weighted joint after the method changed", (): void => {
    const { pose } = rigged();
    refreshSkinPosePalette(pose, Int32Array.of(1));
    pose.palette[1 * SKIN_JOINT_STRIDE + 12] = 99;
    pose.mesh.method = "dual-quaternion";
    refreshSkinPosePalette(pose, Int32Array.of(1));
    assert.equal(jointX(pose, 1), 1);
    assert.equal(pose.palette[1 * SKIN_JOINT_STRIDE + 19], 1);
    assert.equal(pose.paletteMethod, "dual-quaternion");
  });
});
