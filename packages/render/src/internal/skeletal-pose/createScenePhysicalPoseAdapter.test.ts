import type { AutoMovieHumanoidBone, IAutoMovieRigidTransform } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderModelObject } from "../../index";
import { createScenePhysicalPoseAdapter } from "./createScenePhysicalPoseAdapter";

describe("createScenePhysicalPoseAdapter", (): void => {
  /** Matrix inversion and composition error, metres or radians. */
  const FRAME_TOLERANCE: number = 1e-12;

  const level: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 };
  const quarterTurn: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

  /** A hips → head → jaw display chain; the jaw sits 0.1 m above the head. */
  function rig(): { model: IAutoMovieRenderModelObject; hips: THREE.Bone; head: THREE.Bone; jaw: THREE.Bone } {
    const object: THREE.Group = new THREE.Group();
    const hips: THREE.Bone = new THREE.Bone();
    const head: THREE.Bone = new THREE.Bone();
    const jaw: THREE.Bone = new THREE.Bone();
    jaw.position.y = 0.1;
    object.add(hips);
    hips.add(head);
    head.add(jaw);
    const bones: Map<AutoMovieHumanoidBone, THREE.Object3D> = new Map<AutoMovieHumanoidBone, THREE.Object3D>([
      ["hips", hips],
      ["head", head],
      ["jaw", jaw],
    ]);
    return { model: { object, bones, parts: new Map() }, hips, head, jaw };
  }

  function near(actual: THREE.Vector3, expected: THREE.Vector3, name: string): void {
    assert.ok(actual.distanceTo(expected) <= FRAME_TOLERANCE, `${name}: ${actual.toArray()}`);
  }

  test("writes each listed world frame as a local pose under its posed parent", (): void => {
    const { model, head, jaw } = rig();
    createScenePhysicalPoseAdapter(model)({
      hips: { position: { x: 1, y: 0, z: 0 }, rotation: quarterTurn },
      head: { position: { x: 1, y: 1, z: 0 }, rotation: level },
    });
    // The child's world frame is the one given, not composed with the hips' turn.
    near(head.getWorldPosition(new THREE.Vector3()), new THREE.Vector3(1, 1, 0), "head");
    assert.ok(head.getWorldQuaternion(new THREE.Quaternion()).angleTo(new THREE.Quaternion()) <= FRAME_TOLERANCE);
    // An unlisted bone keeps its local pose and follows its parent.
    assert.equal(jaw.position.y, 0.1);
    near(jaw.getWorldPosition(new THREE.Vector3()), new THREE.Vector3(1, 1.1, 0), "jaw");
  });

  test("refuses an unknown bone or a non-unit rotation before writing any bone", (): void => {
    const { model, hips } = rig();
    const apply = createScenePhysicalPoseAdapter(model);
    const cases: readonly (readonly [string, Record<string, IAutoMovieRigidTransform>])[] = [
      ["absent", { hips: { position: { x: 1, y: 0, z: 0 }, rotation: level }, absent: { position: { x: 0, y: 0, z: 0 }, rotation: level } }],
      ["head", { hips: { position: { x: 1, y: 0, z: 0 }, rotation: level }, head: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 2 } } }],
    ];
    for (const [bone, poses] of cases) {
      assert.throws((): void => apply(poses), new RegExp(`Invalid physical display bone frame: ${bone}`, "u"));
      assert.equal(hips.position.x, 0, bone);
    }
  });

  test("refuses a bone under scaled ancestry, even when the scales cancel", (): void => {
    const scaled: THREE.Group = new THREE.Group();
    const head: THREE.Bone = new THREE.Bone();
    scaled.scale.set(2, 1, 1);
    head.scale.set(0.5, 1, 1);
    scaled.add(head);
    const apply = createScenePhysicalPoseAdapter({ object: scaled, bones: new Map([["head", head]]), parts: new Map() });
    assert.throws(
      (): void => apply({ head: { position: { x: 1, y: 0, z: 0 }, rotation: quarterTurn } }),
      /Physical bone display requires metre-scale rig ancestors/u,
    );
    assert.deepEqual(head.position.toArray(), [0, 0, 0]);
    assert.deepEqual(head.quaternion.toArray(), [0, 0, 0, 1]);
  });

  test("clears the bounds of the rig's skinned meshes after a write", (): void => {
    const { model, hips } = rig();
    const skin: THREE.SkinnedMesh = new THREE.SkinnedMesh(new THREE.BufferGeometry());
    skin.bind(new THREE.Skeleton([hips]));
    model.object.add(skin);
    skin.boundingBox = new THREE.Box3();
    skin.boundingSphere = new THREE.Sphere();
    createScenePhysicalPoseAdapter(model)({ hips: { position: { x: 1, y: 0, z: 0 }, rotation: level } });
    assert.equal(skin.boundingBox, null);
    assert.equal(skin.boundingSphere, null);
  });
});
