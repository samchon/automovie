import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createSkinPose } from "./createSkinPose";
import type { ISkinPose } from "./ISkinPose";
import type { ISkinPoseSkin } from "./ISkinPoseSkin";
import { prepareSkinPoseSkin } from "./prepareSkinPoseSkin";

function skinned(indices: number[], weights: number[]): ISkinPose {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(indices, 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
  return createSkinPose({
    geometry,
    skeleton: new THREE.Skeleton([]),
    morphTargetInfluences: undefined,
    bindMatrix: new THREE.Matrix4(),
    bindMatrixInverse: new THREE.Matrix4(),
    method: "linear",
  });
}

describe("prepareSkinPoseSkin", (): void => {
  test("reads the skin attributes, their versions and the weighted slots", (): void => {
    const pose: ISkinPose = skinned([3, 1, 0, 0], [0.5, 0.5, 0, 0]);
    const skin: ISkinPoseSkin = prepareSkinPoseSkin(pose);
    assert.equal(skin.indices, pose.mesh.geometry.getAttribute("skinIndex"));
    assert.equal(skin.weights, pose.mesh.geometry.getAttribute("skinWeight"));
    assert.deepEqual([...skin.used], [1, 3]);
    assert.equal(pose.skin, skin);
  });

  test("keeps the skin while neither attribute changed", (): void => {
    const pose: ISkinPose = skinned([3, 1, 0, 0], [0.5, 0.5, 0, 0]);
    const skin: ISkinPoseSkin = prepareSkinPoseSkin(pose);
    const attribute = pose.mesh.geometry.getAttribute("position");
    pose.posePosition = { attribute: new THREE.Float32BufferAttribute([0, 0, 0], 3), version: 0 };
    pose.palettePending = false;
    pose.paletteMethod = "linear";
    assert.equal(prepareSkinPoseSkin(pose), skin);
    assert.equal(attribute, undefined);
    assert.notEqual(pose.posePosition, null);
    assert.deepEqual([pose.palettePending, pose.paletteMethod], [false, "linear"]);
  });

  test("rereads a changed skin, dropping the pose; the method survives only when the slots did", (): void => {
    const pose: ISkinPose = skinned([3, 1, 0, 0], [0.5, 0.5, 0, 0]);
    prepareSkinPoseSkin(pose);
    const weights = pose.mesh.geometry.getAttribute("skinWeight");
    const settle = (): void => {
      pose.posePosition = { attribute: weights, version: 0 };
      pose.palettePending = false;
      pose.paletteMethod = "linear";
    };
    settle();
    weights.setXYZW(0, 0.25, 0.75, 0, 0);
    weights.needsUpdate = true;
    prepareSkinPoseSkin(pose);
    assert.deepEqual([pose.posePosition, pose.palettePending, pose.paletteMethod], [null, true, "linear"]);
    settle();
    weights.setXYZW(0, 1, 0, 0, 0);
    weights.needsUpdate = true;
    assert.deepEqual([...prepareSkinPoseSkin(pose).used], [3]);
    assert.deepEqual([pose.posePosition, pose.palettePending, pose.paletteMethod], [null, true, null]);
  });

  test("refuses a geometry whose skin attributes are missing", (): void => {
    const pose: ISkinPose = skinned([0, 0, 0, 0], [1, 0, 0, 0]);
    pose.mesh.geometry.deleteAttribute("skinWeight");
    assert.throws(() => prepareSkinPoseSkin(pose), /"skinWeight" must be a buffer attribute/);
  });
});
