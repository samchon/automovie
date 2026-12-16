import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { createSkinPose } from "./createSkinPose";
import type { ISkinPose } from "./ISkinPose";
import type { ISkinPoseMesh } from "./ISkinPoseMesh";
import type { ISkinPoseSkin } from "./ISkinPoseSkin";
import { SKIN_POSE_TEMPLATE } from "./SKIN_POSE_TEMPLATE";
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
  test("keeps a template scan across actor weight replacement and disposal", (): void => {
    class Weights extends THREE.BufferAttribute {
      public reads: number = 0;
      public override getX(index: number): number {
        ++this.reads;
        return super.getX(index);
      }
    }
    const model = createSkinnedTubeModel("linear");
    const template = prepareSceneModel(model);
    const a = template.instantiate();
    const b = template.instantiate();
    const first = a.model.parts.get("tube");
    const second = b.model.parts.get("tube");
    assert.ok(first instanceof PosedSkinnedMesh && second instanceof PosedSkinnedMesh);
    const shared = first.geometry;
    const weights = new Weights(shared.getAttribute("skinWeight").array, 4);
    shared.setAttribute("skinWeight", weights);
    first.computeBoundingSphere();
    second.computeBoundingSphere();
    const owner = (second as ISkinPoseMesh)[SKIN_POSE_TEMPLATE];
    assert.ok(owner?.skinSnapshot);
    const original = owner.skinSnapshot;
    assert.equal(weights.reads, weights.count);

    const own = new Weights(new Float32Array(weights.count * 4), 4);
    for (let i = 0; i < own.count; ++i) own.setX(i, 1);
    first.geometry = new THREE.BufferGeometry()
      .setAttribute("position", shared.getAttribute("position"))
      .setAttribute("skinIndex", shared.getAttribute("skinIndex"))
      .setAttribute("skinWeight", own);
    first.skeleton.bones[1]!.position.x = 4;
    first.skeleton.bones[1]!.updateMatrixWorld(true);
    first.computeBoundingSphere();
    assert.equal(own.reads, own.count);
    const point = new THREE.Vector3();
    const top = own.count - 1;
    const x = shared.getAttribute("position").getX(top);
    assert.ok(Math.abs(first.getVertexPosition(top, point).x - x) < 1e-6);
    own.setXYZW(top, 0, 1, 0, 0);
    own.needsUpdate = true;
    assert.ok(Math.abs(first.getVertexPosition(top, point).x - x - 4) < 1e-6);
    first.geometry.dispose();
    a.dispose();
    b.dispose();

    const c = template.instantiate();
    const third = c.model.parts.get("tube");
    assert.ok(third instanceof PosedSkinnedMesh);
    third.computeBoundingSphere();
    assert.equal(weights.reads, weights.count);
    assert.equal(owner.skinSnapshot, original);
    assert.ok(Math.abs(third.getVertexPosition(top, point).x - x) < 1e-6);
    template.dispose(true);
    assert.equal(owner.skinSnapshot, undefined);
    assert.ok(c.disposed);
    assert.throws(() => template.instantiate(), /disposed/);
  });

  test("tracks both index and weight revisions across eight-slot actors", (): void => {
    const a = skinned([1, 2, 0, 0], [0.5, 0, 0, 0]);
    const geometry = a.mesh.geometry;
    const indices = new THREE.Uint16BufferAttribute([8, 9, 0, 0], 4);
    const weights = new THREE.Float32BufferAttribute([0.5, 0, 0, 0], 4);
    geometry.setAttribute("skinIndex1", indices);
    geometry.setAttribute("skinWeight1", weights);
    const mesh: ISkinPoseMesh = { ...a.mesh, [SKIN_POSE_TEMPLATE]: { geometry } };
    const first = createSkinPose(mesh);
    const second = createSkinPose({ ...mesh, skeleton: new THREE.Skeleton([]) });
    const check = (expected: number[]): void => {
      const skin = prepareSkinPoseSkin(second);
      assert.deepEqual([...skin.used], expected);
      assert.equal(prepareSkinPoseSkin(first), skin);
    };
    check([1, 8]);
    indices.setX(0, 300);
    indices.needsUpdate = true;
    check([1, 300]);
    weights.setXYZW(0, 0, 0.5, 0, 0);
    weights.needsUpdate = true;
    check([1, 9]);
    geometry.setAttribute("skinIndex1", new THREE.Uint16BufferAttribute([0, 4, 0, 0], 4));
    check([1, 4]);
    geometry.deleteAttribute("skinIndex1");
    geometry.deleteAttribute("skinWeight1");
    check([1]);
  });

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
