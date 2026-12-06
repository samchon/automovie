import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createSkinPose } from "./createSkinPose";
import type { ISkinPose } from "./ISkinPose";
import type { ISkinPoseMesh } from "./ISkinPoseMesh";

describe("createSkinPose", (): void => {
  test("opens a pose of the mesh with nothing cached and the joint table pending", (): void => {
    const mesh: ISkinPoseMesh = {
      geometry: new THREE.BufferGeometry(),
      skeleton: new THREE.Skeleton([]),
      morphTargetInfluences: undefined,
      bindMatrix: new THREE.Matrix4(),
      bindMatrixInverse: new THREE.Matrix4(),
      method: "linear",
    };
    const pose: ISkinPose = createSkinPose(mesh);
    assert.equal(pose.mesh, mesh);
    assert.deepEqual([pose.posed.length, pose.palette.length, pose.matrices.length], [0, 0, 0]);
    assert.ok(pose.extent.isEmpty());
    assert.deepEqual([pose.radius, pose.padding], [0, 0]);
    assert.deepEqual(
      [pose.skin, pose.restPosition, pose.posePosition, pose.paletteMethod, pose.paletteSkeleton, pose.enclosure],
      [null, null, null, null, null, undefined],
    );
    assert.deepEqual([pose.palettePending, pose.poseMorphs, pose.poseMorphsRelative], [true, [], false]);
    assert.notEqual(pose.rest, pose.envelope);
  });
});
