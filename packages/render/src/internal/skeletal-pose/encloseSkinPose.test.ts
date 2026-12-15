import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { buildSparseMorphLayout } from "../scene-assembly/buildSparseMorphLayout";
import type { ISparseMorphLayout } from "../scene-assembly/ISparseMorphLayout";
import { createSkinPose } from "./createSkinPose";
import { encloseSkinPose } from "./encloseSkinPose";
import { evaluateSkinPose } from "./evaluateSkinPose";
import type { ISkinPose } from "./ISkinPose";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";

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

  test("expands the joint-only sphere conservatively for relative stock morphs without CPU vertex skinning", (): void => {
    const pose: ISkinPose = rigged(0.35);
    pose.mesh.geometry.morphTargetsRelative = true;
    const delta0: THREE.Float32BufferAttribute = new THREE.Float32BufferAttribute(
      [0.3, -0.4, 0, 0, 0.25, 0],
      3,
    );
    const delta1: THREE.Float32BufferAttribute = new THREE.Float32BufferAttribute(
      [0, 0, 0.2, -0.15, 0, -0.2],
      3,
    );
    pose.mesh.geometry.morphAttributes.position = [delta0, delta1];
    pose.mesh.morphTargetInfluences = [0.8, -0.5];

    const sphere: THREE.Sphere = new THREE.Sphere();
    assert.equal(encloseSkinPose(pose, sphere), true);
    // CPU posed buffer was not evaluated by encloseSkinPose.
    assert.equal(pose.posed.length, 0);

    // Every CPU-evaluated morphed + skinned vertex must sit strictly inside the sphere.
    evaluateSkinPose(pose, true);
    for (let i: number = 0; i < pose.posed.length; i += 3) {
      assert.ok(
        sphere.containsPoint(new THREE.Vector3().fromArray(pose.posed, i)),
      );
    }

    // Changing morph weight updates the envelope radius without re-scanning rest vertices.
    const rBefore: number = sphere.radius;
    pose.mesh.morphTargetInfluences = [1.5, -1.0];
    assert.equal(encloseSkinPose(pose, sphere), true);
    assert.ok(sphere.radius > rBefore);
    evaluateSkinPose(pose, true);
    for (let i: number = 0; i < pose.posed.length; i += 3) {
      assert.ok(
        sphere.containsPoint(new THREE.Vector3().fromArray(pose.posed, i)),
      );
    }

    // Mutating relative morph deltas and bumping attribute version updates cached radius.
    const rBeforeEdit: number = sphere.radius;
    delta0.setXYZ(0, 1.2, 0, 0);
    delta0.needsUpdate = true;
    assert.equal(encloseSkinPose(pose, sphere), true);
    assert.ok(sphere.radius > rBeforeEdit);
    evaluateSkinPose(pose, true);
    for (let i: number = 0; i < pose.posed.length; i += 3) {
      assert.ok(
        sphere.containsPoint(new THREE.Vector3().fromArray(pose.posed, i)),
      );
    }

    // Non-finite weight safely falls back to exact evaluation.
    pose.mesh.morphTargetInfluences = [Number.NaN, 0];
    assert.equal(encloseSkinPose(pose, sphere), false);
  });

  test("expands the joint-only sphere for CSR sparse GPU morphs and skips evaluateSkinPose in readBoundingSphere", (): void => {
    const root: THREE.Bone = new THREE.Bone();
    const tip: THREE.Bone = new THREE.Bone();
    tip.position.set(0, 1, 0);
    tip.rotation.z = 0.4;
    const bones: THREE.Bone[] = [root, tip];
    for (const bone of bones) bone.updateMatrixWorld(true);

    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([1, 0, 0, -1, 0, 0, 0, 0.5, 0], 3),
    );
    geometry.setAttribute(
      "skinIndex",
      new THREE.Uint16BufferAttribute([0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0], 4),
    );
    geometry.setAttribute(
      "skinWeight",
      new THREE.Float32BufferAttribute(
        [1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0],
        4,
      ),
    );
    const layout: ISparseMorphLayout = buildSparseMorphLayout(
      [
        {
          name: "smile",
          indices: [0, 2],
          positions: [0.3, 0.4, 0, 0, 0.2, -0.15],
          normals: null,
        },
        {
          name: "blink",
          indices: [1],
          positions: [0, -0.25, 0.25],
          normals: null,
        },
      ],
      3,
    );
    geometry.userData.automovieMorphLayout = layout;

    const mesh: PosedSkinnedMesh = new PosedSkinnedMesh(
      geometry,
      new THREE.MeshBasicMaterial(),
      "dual-quaternion",
    );
    mesh.bind(
      new THREE.Skeleton(bones, [new THREE.Matrix4(), new THREE.Matrix4()]),
    );
    mesh.morphTargetInfluences = [0.75, -0.6];

    let askedExact: boolean = false;
    const sphere: THREE.Sphere | null = mesh.readBoundingSphere((): boolean => {
      askedExact = true;
      return false;
    });
    assert.ok(sphere !== null);
    assert.equal(askedExact, false);

    // Every exact posed vertex must lie inside the conservative culling sphere.
    const pt: THREE.Vector3 = new THREE.Vector3();
    for (let v: number = 0; v < 3; ++v) {
      mesh.getVertexPosition(v, pt);
      assert.ok(sphere.containsPoint(pt));
    }

    // Editing sparse posEntries in place and bumping layout.version refreshes the bound.
    const prevRadius: number = sphere.radius;
    layout.posEntries[0] = 1.5;
    layout.version += 1;
    mesh.invalidatePose();
    const updated: THREE.Sphere | null = mesh.readBoundingSphere((): boolean => {
      askedExact = true;
      return false;
    });
    assert.ok(updated !== null);
    assert.equal(askedExact, false);
    assert.ok(updated.radius > prevRadius);
    for (let v: number = 0; v < 3; ++v) {
      mesh.getVertexPosition(v, pt);
      assert.ok(updated.containsPoint(pt));
    }

    layout.dispose();
    geometry.dispose();
  });
});
