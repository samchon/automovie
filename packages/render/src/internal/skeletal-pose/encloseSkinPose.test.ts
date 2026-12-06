import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createSkinPose } from "./createSkinPose";
import { encloseSkinPose } from "./encloseSkinPose";
import { evaluateSkinPose } from "./evaluateSkinPose";
import type { ISkinPose } from "./ISkinPose";

function rigged(turn: number = 0): ISkinPose {
  const root: THREE.Bone = new THREE.Bone();
  const tip: THREE.Bone = new THREE.Bone();
  tip.position.set(0, 1, 0);
  tip.rotation.z = turn;
  const bones: THREE.Bone[] = [root, tip];
  for (const bone of bones) bone.updateMatrixWorld(true);
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([1, 0, 0, -1, 0, 0], 3));
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute([0, 0, 0, 0, 1, 0, 0, 0], 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0], 4));
  return createSkinPose({
    geometry,
    skeleton: new THREE.Skeleton(bones, [new THREE.Matrix4(), new THREE.Matrix4()]),
    morphTargetInfluences: undefined,
    bindMatrix: new THREE.Matrix4(),
    bindMatrixInverse: new THREE.Matrix4(),
    method: "dual-quaternion",
  });
}

describe("encloseSkinPose", (): void => {
  test("writes a joint-only sphere that holds every posed vertex", (): void => {
    const pose: ISkinPose = rigged(0.3);
    const sphere: THREE.Sphere = new THREE.Sphere();
    assert.equal(encloseSkinPose(pose, sphere), true);
    assert.equal(pose.enclosure, true);
    evaluateSkinPose(pose);
    for (let i: number = 0; i < pose.posed.length; i += 3)
      assert.ok(sphere.containsPoint(new THREE.Vector3().fromArray(pose.posed, i)));
  });

  test("writes an empty sphere for a mesh without vertices", (): void => {
    const pose: ISkinPose = rigged();
    pose.mesh.geometry.setAttribute("position", new THREE.Float32BufferAttribute([], 3));
    const sphere: THREE.Sphere = new THREE.Sphere(new THREE.Vector3(), 4);
    assert.equal(encloseSkinPose(pose, sphere), true);
    assert.ok(sphere.isEmpty());
  });

  test("declines while a morph is live, marking the table pending, and leaves the sphere unwritten", (): void => {
    const pose: ISkinPose = rigged();
    pose.mesh.geometry.morphAttributes.position = [new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3)];
    pose.mesh.morphTargetInfluences = [0.5];
    pose.palettePending = false;
    const sphere: THREE.Sphere = new THREE.Sphere(new THREE.Vector3(), 4);
    assert.equal(encloseSkinPose(pose, sphere), false);
    assert.equal(pose.palettePending, true);
    assert.equal(sphere.radius, 4);
  });

  test("declines weighted rotations too far apart and remembers it until the joints change", (): void => {
    const pose: ISkinPose = rigged(Math.PI * 0.9);
    const sphere: THREE.Sphere = new THREE.Sphere(new THREE.Vector3(), 4);
    assert.equal(encloseSkinPose(pose, sphere), false);
    assert.equal(pose.enclosure, false);
    assert.equal(encloseSkinPose(pose, sphere), false);
    assert.equal(sphere.radius, 4);
  });
});
