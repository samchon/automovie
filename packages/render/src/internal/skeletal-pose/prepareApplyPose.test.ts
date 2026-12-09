import assert from "node:assert/strict";
import { test } from "vitest";
import { Bone, Group, Vector3, type Object3D } from "three";

import {
  AutoMovieEngineKinematics,
  AutoMovieEngineSkinning,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMoviePose,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import { buildSceneModel } from "../scene-assembly/buildSceneModel";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";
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

test("matches engine CPU skinning with roll helpers and multi-factor corrective morph targets", () => {
  const identity: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const skeleton: IAutoMovieSkeleton = {
    id: "twist-rig",
    bones: [
      { bone: "hips", parent: null, constraint: null, rest: identity },
      {
        bone: "leftUpperArm",
        parent: "hips",
        constraint: null,
        rest: { ...identity, translation: { x: 0, y: 1, z: 0.2 } },
      },
    ],
  };
  const mesh: IAutoMovieMesh = {
    positions: [0.1, 1.0, 0.2, 0.1, 0.8, 0.2, 0.0, 0.9, 0.3],
    normals: null,
    uvs: null,
    indices: [0, 1, 2],
    skin: {
      joints: ["leftUpperArm", "leftUpperArmTwist"],
      rollHelpers: [
        {
          name: "leftUpperArmTwist",
          parent: "leftUpperArm",
          source: "leftUpperArm",
          rest: identity,
          rollAxis: "y",
          weight: -0.5,
        },
      ],
      boneIndices: [1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0],
      weights: [1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0],
      method: "dual-quaternion",
    },
    targets: [
      {
        name: "deltoid_fix",
        positions: [0, 0.05, 0, 0, 0, 0, 0, 0.02, 0],
        normals: null,
        driver: {
          bone: "leftUpperArm",
          axis: "abduction",
          curve: { points: [{ source: 0, output: 0 }, { source: 90, output: 1 }] },
          factors: [
            {
              bone: "leftUpperArm",
              axis: "twist",
              curve: { points: [{ source: 0, output: 0 }, { source: 60, output: 1 }] },
            },
          ],
        },
      },
    ],
  };
  const model: IAutoMovieModel = {
    id: "twist-actor",
    name: "twist-actor",
    origin: "generated",
    asset: null,
    parts: [
      {
        id: "arm",
        name: "arm",
        geometry: { type: "mesh", mesh },
        material: null,
        attachedBone: null,
        transform: null,
      },
    ],
    skeleton,
    body: null,
    materials: [],
  };
  const built = buildSceneModel(model);
  const apply = prepareApplyPose(built, skeleton);
  const resolve = AutoMovieEngineKinematics.prepareResolvePose(skeleton);
  const restBones = resolve({ skeleton: skeleton.id, root: null, joints: [] });
  const skinInto = AutoMovieEngineSkinning.prepareSkinMeshInto(mesh, restBones);
  const readMorphs = AutoMovieEngineSkinning.prepareMorphTargetWeights(
    mesh.targets!,
  );

  const posedPose: IAutoMoviePose = {
    skeleton: skeleton.id,
    root: null,
    joints: [{ bone: "leftUpperArm", flexion: 25, abduction: 60, twist: 45 }],
  };
  apply(posedPose);
  built.object.updateMatrixWorld(true);

  const skinnedMesh = built.parts.get("arm") as PosedSkinnedMesh;
  const cpuOut = new Float64Array(mesh.positions.length);
  skinInto(resolve(posedPose), cpuOut, readMorphs(posedPose));

  const rendered = new Vector3();
  for (let v = 0; v < 3; ++v) {
    skinnedMesh.getVertexPosition(v, rendered);
    assert.ok(
      Math.hypot(
        rendered.x - cpuOut[v * 3]!,
        rendered.y - cpuOut[v * 3 + 1]!,
        rendered.z - cpuOut[v * 3 + 2]!,
      ) < 1e-5,
      `vertex ${v} parity mismatch`,
    );
  }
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
