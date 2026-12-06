import type { AutoMovieHumanoidBone, IAutoMovieRigLocalTransform } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderModelObject } from "../../scene/IAutoMovieRenderModelObject";
import { applySceneRigLocals } from "./applySceneRigLocals";

interface IRig {
  stage: THREE.Group;
  target: IAutoMovieRenderModelObject;
  hips: THREE.Bone;
  spine: THREE.Bone;
}

/** A model two metres along +Z on its stage, hips and spine scaled and with local matrices updated only by hand. */
function rig(): IRig {
  const stage: THREE.Group = new THREE.Group();
  stage.position.set(0, 0, 2);
  const object: THREE.Group = new THREE.Group();
  const hips: THREE.Bone = new THREE.Bone();
  const spine: THREE.Bone = new THREE.Bone();
  for (const bone of [hips, spine]) {
    bone.scale.set(2, 2, 2);
    bone.matrixAutoUpdate = false;
  }
  stage.add(object);
  object.add(hips);
  hips.add(spine);
  return {
    stage,
    hips,
    spine,
    target: {
      object,
      bones: new Map<AutoMovieHumanoidBone, THREE.Object3D>([
        ["hips", hips],
        ["spine", spine],
      ]),
      parts: new Map(),
    },
  };
}

const IDENTITY: IAutoMovieRigLocalTransform["rotation"] = [0, 0, 0, 1];

/** A quarter turn about +Z. */
const QUARTER: IAutoMovieRigLocalTransform["rotation"] = [0, 0, Math.SQRT1_2, Math.SQRT1_2];

function world(object: THREE.Object3D): number[] {
  return new THREE.Vector3().setFromMatrixPosition(object.matrixWorld).toArray().map((value: number): number => Math.round(value * 1e9) / 1e9 + 0);
}

describe("applySceneRigLocals", (): void => {
  test("writes the root and every bone's local translation and rotation at unit scale, then the world matrices", (): void => {
    const { target, hips, spine } = rig();
    applySceneRigLocals(
      target,
      new Map<AutoMovieHumanoidBone, IAutoMovieRigLocalTransform>([
        ["hips", { translation: [0, 1, 0], rotation: QUARTER }],
        ["spine", { translation: [1, 0, 0], rotation: IDENTITY }],
      ]),
      { translation: [1, 0, 0], rotation: IDENTITY },
    );
    assert.deepEqual([...hips.scale.toArray(), ...spine.scale.toArray()], [1, 1, 1, 1, 1, 1]);
    // Root (1, 0, 2) on the stage; hips one up; the spine one along the hips' turned +X, which is +Y.
    assert.deepEqual([world(target.object), world(hips), world(spine)], [[1, 0, 2], [1, 1, 2], [1, 2, 2]]);
  });

  test("refuses locals that miss, add or bend a mapped bone, before writing any", (): void => {
    const cases: [label: string, locals: [AutoMovieHumanoidBone, IAutoMovieRigLocalTransform][], root: IAutoMovieRigLocalTransform, message: string][] = [
      ["one bone short", [["hips", { translation: [0, 0, 0], rotation: IDENTITY }]], { translation: [0, 0, 0], rotation: IDENTITY }, "Rig locals must contain exactly the target's mapped bones"],
      [
        "another bone in its place",
        [["hips", { translation: [0, 0, 0], rotation: IDENTITY }], ["chest", { translation: [0, 0, 0], rotation: IDENTITY }]],
        { translation: [0, 0, 0], rotation: IDENTITY },
        'Rig locals omit mapped bone "spine"',
      ],
      [
        "a bone's rotation not a unit quaternion",
        [["hips", { translation: [0, 0, 0], rotation: IDENTITY }], ["spine", { translation: [0, 0, 0], rotation: [0, 0, 0, 2] }]],
        { translation: [0, 0, 0], rotation: IDENTITY },
        'Invalid rig local "spine": expected metric TR and a unit quaternion',
      ],
      [
        "the root's rotation not a unit quaternion",
        [["hips", { translation: [0, 0, 0], rotation: IDENTITY }], ["spine", { translation: [0, 0, 0], rotation: IDENTITY }]],
        { translation: [5, 0, 0], rotation: [0, 0, 0, 0] },
        'Invalid rig local "root": expected metric TR and a unit quaternion',
      ],
    ];
    for (const [label, locals, root, message] of cases) {
      const { target, hips } = rig();
      assert.throws((): void => applySceneRigLocals(target, new Map(locals), root), { message }, label);
      assert.deepEqual([target.object.position.toArray(), hips.scale.toArray()], [[0, 0, 0], [2, 2, 2]], label);
    }
  });
});
