import { Bone, Group, Vector3, type Object3D } from "three";

import type {
  AutoMovieHumanoidBone,
  IAutoMoviePose,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareApplyPose } from "./prepareApplyPose";

test("writes the local bone rotation and restores staged placement at a null root", () => {
  const { apply, hip, object, pose } = poseFixture();
  apply(pose);
  assertVector(new Vector3(1, 0, 0).applyQuaternion(hip.quaternion), [0, 1, 0]);
  assertVector(new Vector3(1, 0, 0).applyQuaternion(object.quaternion), [-1, 0, 0]);
  assert.deepEqual(object.scale.toArray(), [1, 1, 1]);
  assert.deepEqual(object.getWorldPosition(new Vector3()).toArray(), [10, -3, -1]);

  apply({ ...pose, root: null });
  assert.deepEqual(object.quaternion.toArray(), [0, 0, 0, 1]);
  assert.deepEqual(object.getWorldPosition(new Vector3()).toArray(), [8, -4, 2]);
  assertVector(new Vector3(1, 0, 0).applyQuaternion(hip.quaternion), [0, 1, 0]);
});

test("reports each unmapped authored bone independently of earlier returned arrays", () => {
  const { apply, pose } = poseFixture();
  const missing = apply(pose);
  assert.deepEqual(missing, ["spine"]);
  missing.push("neck");
  const next = apply({ ...pose, root: null });
  assert.notStrictEqual(next, missing);
  assert.deepEqual(next, ["spine"]);
});

function assertVector(vector: Vector3, expected: readonly [number, number, number]): void {
  const [x, y, z] = expected;
  const pairs: [actual: number, expected: number][] = [
    [vector.x, x],
    [vector.y, y],
    [vector.z, z],
  ];
  for (const [coordinate, value] of pairs)
    assert.ok(Math.abs(coordinate - value) <= 16 * Number.EPSILON);
}

function poseFixture() {
  const identity: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const skeleton: IAutoMovieSkeleton = {
    id: "rig",
    bones: [
      {
        bone: "hips",
        parent: null,
        constraint: null,
        rest: {
          ...identity,
          rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
        },
      },
      { bone: "spine", parent: "hips", constraint: null, rest: identity },
    ],
  };
  const staged = new Group();
  staged.position.set(8, -4, 2);
  const object = new Group();
  const hip = new Bone();
  object.add(hip);
  staged.add(object);

  const apply = prepareApplyPose(
    {
      object,
      bones: new Map<AutoMovieHumanoidBone, Object3D>([["hips", hip]]),
      parts: new Map(),
    },
    skeleton,
  );
  const pose: IAutoMoviePose = {
    skeleton: skeleton.id,
    root: {
      translation: { x: 2, y: 1, z: -3 },
      rotation: { x: 0, y: 1, z: 0, w: 0 },
      scale: { x: 2, y: 3, z: 4 },
    },
    joints: [],
  };
  return { apply, hip, object, pose };
}
