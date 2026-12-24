import { prepareRenderRig } from "./prepareRenderRig";
import { readRenderRig } from "./readRenderRig";
import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";
import { Bone, Group, Vector3, type Mesh, type Object3D } from "three";

import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
  IAutoMoviePose,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import { buildSceneModel } from "../scene-assembly/buildSceneModel";
import { createMorphRegionTubeModel } from "../test/render/createMorphRegionTubeModel";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { prepareApplyPose } from "./prepareApplyPose";

test("writes the local bone rotation and restores staged placement at a null root", () => {
  const { apply, hip, object, pose } = poseFixture();
  apply(pose);
  assertVector(new Vector3(1, 0, 0).applyQuaternion(hip.quaternion), [0, 1, 0]);
  assertVector(new Vector3(1, 0, 0).applyQuaternion(object.quaternion), [-1, 0, 0]);
  assert.deepEqual(object.scale.toArray(), [2, 3, 4]);
  assert.deepEqual(object.getWorldPosition(new Vector3()).toArray(), [10, -3, -1]);

  apply({ ...pose, root: null });
  assert.deepEqual(object.scale.toArray(), [1, 1, 1]);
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
          factors: [
            {
              type: "joint",
              bone: "leftUpperArm",
              axis: "abduction",
              curve: { points: [{ source: 0, output: 0 }, { source: 90, output: 1 }] },
            },
            {
              type: "joint",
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
  const rig = prepareRenderRig({ skeleton: skeleton });
  const restBones = readRenderRig(rig, { pose: { skeleton: skeleton.id, root: null, joints: [] } }).bones;
  const skinInto = AutoMovieGeometrySkinning.prepareSkinMeshInto(mesh, restBones);
  const readMorphs = AutoMovieGeometrySkinning.prepareMorphTargetWeights(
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
  skinInto(readRenderRig(rig, { pose: posedPose }).bones, cpuOut, readMorphs(posedPose));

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

test("drives a corrective by the weights written on two targets of other pieces", () => {
  const model: IAutoMovieModel = createMorphRegionTubeModel();
  const geometry = model.parts[0]!.geometry;
  assert.ok(geometry.type === "mesh");
  const line = { points: [{ source: 0, output: 0 }, { source: 1, output: 1 }] };
  // Rings of the tube far from each other become meshes of their own.
  const ring = (r: number): number[] => Array.from({ length: 16 }, (_, s) => 16 * r + s);
  const lift = (name: string, r: number): IAutoMovieMeshMorphTarget => ({
    name, indices: ring(r), positions: ring(r).flatMap(() => [0, 0.01, 0]), normals: null,
  });
  geometry.mesh.targets = [
    lift("mouthPucker", 3),
    lift("mouthRollLower", 13),
    {
      ...lift("pucker_roll", 8),
      driver: {
        factors: [
          { type: "expression", target: "mouthPucker", curve: line },
          { type: "expression", target: "mouthRollLower", curve: line },
        ],
      },
    },
  ];
  const built = buildSceneModel(model);
  const apply = prepareApplyPose(built, model.skeleton!);
  const read = (weights: Record<string, number>): number[] => {
    const driven: number[] = [];
    const write = (visit: (name: string, influences: number[], index: number) => void): void =>
      built.object.traverse((object) => {
        const { morphTargetDictionary, morphTargetInfluences } = object as Mesh;
        for (const [name, index] of Object.entries(morphTargetDictionary ?? {}))
          visit(name, morphTargetInfluences!, index);
      });
    write((name, influences, index) => {
      if (name in weights) influences[index] = weights[name]!;
    });
    apply({ skeleton: model.skeleton!.id, root: null, joints: [] });
    write((name, influences, index) => {
      if (name === "pucker_roll") driven.push(influences[index]!);
    });
    return driven;
  };
  for (const [mouthPucker, mouthRollLower] of [[1, 0.5], [0.5, 0.5], [1, 0]] as const) {
    const driven: number[] = read({ mouthPucker, mouthRollLower });
    assert.ok(driven.length > 0);
    for (const weight of driven) assert.equal(weight, mouthPucker * mouthRollLower);
  }
});

test("poses skeleton helpers, their follow and their correctives as engine CPU skinning does", () => {
  const identity: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const at = (x: number, y: number, z: number): IAutoMovieTransform => ({
    ...identity,
    translation: { x, y, z },
  });
  const skeleton: IAutoMovieSkeleton = {
    id: "face-rig",
    bones: [
      { bone: "hips", parent: null, constraint: null, rest: at(0, 1, 0) },
      { bone: "head", parent: "hips", constraint: null, rest: at(0, 0.6, 0) },
      { bone: "leftEye", parent: "head", constraint: null, rest: at(0.03, 0.1, 0.05) },
    ],
    helpers: [
      {
        bone: "leftUpperLid",
        parent: "head",
        rest: at(0.03, 0.1, 0.05),
        constraint: { flexion: { min: -30, max: 50 }, abduction: null, twist: null },
        follow: {
          source: "leftEye",
          terms: [{ from: "flexion", to: "flexion", positive: 0.5, negative: 0.25 }],
        },
      },
      {
        bone: "tongueRoot",
        parent: "head",
        rest: at(0, -0.04, 0.02),
        constraint: { flexion: null, abduction: null, twist: null },
        slide: { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0.01 } },
      },
      {
        bone: "tongueTip",
        parent: "tongueRoot",
        rest: at(0, 0, 0.05),
        constraint: { flexion: { min: -60, max: 60 }, abduction: null, twist: null },
      },
    ],
  };
  const mesh: IAutoMovieMesh = {
    positions: [0.03, 1.71, 0.062, 0, 1.56, 0.03, 0, 1.56, 0.09],
    normals: null,
    uvs: null,
    indices: [0, 1, 2],
    skin: {
      joints: ["leftUpperLid", "tongueRoot", "tongueTip"],
      boneIndices: [0, 0, 0, 0, 1, 0, 0, 0, 2, 1, 0, 0],
      weights: [1, 0, 0, 0, 1, 0, 0, 0, 0.75, 0.25, 0, 0],
    },
    targets: [
      {
        name: "lidFold",
        positions: [0, -0.002, 0.001, 0, 0, 0, 0, 0, 0],
        normals: null,
        driver: {
          factors: [
            {
              type: "joint",
              bone: "leftUpperLid",
              axis: "flexion",
              curve: { points: [{ source: 0, output: 0 }, { source: 40, output: 1 }] },
            },
          ],
        },
      },
    ],
  };
  const model: IAutoMovieModel = {
    id: "face-actor",
    name: "face-actor",
    origin: "generated",
    asset: null,
    parts: [
      {
        id: "face",
        name: "face",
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
  assert.deepEqual([...(built.helpers?.keys() ?? [])], ["leftUpperLid", "tongueRoot", "tongueTip"]);
  assert.equal(built.helpers!.get("tongueTip")!.parent, built.helpers!.get("tongueRoot"));
  const apply = prepareApplyPose(built, skeleton);
  const rig = prepareRenderRig({ skeleton: skeleton });
  const restBones = readRenderRig(rig, { pose: { skeleton: skeleton.id, root: null, joints: [] } }).bones;
  const skinInto = AutoMovieGeometrySkinning.prepareSkinMeshInto(mesh, restBones, skeleton.helpers);
  const readMorphs = AutoMovieGeometrySkinning.prepareMorphTargetWeights(mesh.targets!);

  // The eye's 40 degrees give the lid 20 by follow, half its fold's weight.
  const pose: IAutoMoviePose = {
    skeleton: skeleton.id,
    root: null,
    joints: [{ bone: "leftEye", flexion: 40, abduction: null, twist: null }],
    helpers: [
      { bone: "tongueRoot", flexion: null, abduction: null, twist: null, translation: { x: 0, y: 0, z: 0.006 } },
      { bone: "tongueTip", flexion: 35, abduction: null, twist: null },
    ],
  };
  apply(pose);
  built.object.updateMatrixWorld(true);
  const sample = readRenderRig(rig, { pose });
  const placed: IAutoMoviePose = sample.pose;
  assert.equal(readMorphs(placed)[0], 0.5);

  const skinnedMesh = built.parts.get("face") as PosedSkinnedMesh;
  const cpuOut = new Float64Array(mesh.positions.length);
  skinInto(sample.bones, cpuOut, readMorphs(placed), placed.helpers);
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
    assert.ok(
      Math.hypot(
        rendered.x - mesh.positions[v * 3]!,
        rendered.y - mesh.positions[v * 3 + 1]!,
        rendered.z - mesh.positions[v * 3 + 2]!,
      ) > 1e-3,
      `vertex ${v} stayed at rest`,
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
      bones: new Map<string, Object3D>([["hips", hip]]),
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
