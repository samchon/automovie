import {
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
  IAutoMovieRigAxis,
  IAutoMovieRigJoint,
  IAutoMovieRigPose,
  IAutoMovieSkinRig,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { buildSceneModel } from "../scene-assembly/buildSceneModel";
import { createMorphRegionTubeModel } from "../test/render/createMorphRegionTubeModel";
import { createTubeRig } from "../test/render/createTubeRig";
import type { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import type { IRebindableApplyPose } from "./IRebindableApplyPose";
import { prepareRebindableApplyPose } from "./prepareRebindableApplyPose";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

function near(found: ArrayLike<number>, asked: ArrayLike<number>, tolerance: number = 1e-12): void {
  assert.equal(found.length, asked.length);
  for (let i: number = 0; i < asked.length; ++i)
    assert.ok(Math.abs(found[i]! - asked[i]!) <= tolerance, `${Array.from(found)} against ${Array.from(asked)}`);
}

/** Hang a link on another one by one axis, with the id of the link as that of the joint. */
function hang(child: string, parent: string, position: IAutoMovieVector3, id: string, motion: IAutoMovieRigAxis["motion"], direction: IAutoMovieVector3): IAutoMovieRigJoint {
  return { id: child, parent, child, frame: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    motion: { type: "axes", axes: [{ id, motion, direction, range: null, rest: 0 }] } };
}

function modelOf(mesh: IAutoMovieMesh, rig: IAutoMovieSkinRig): IAutoMovieModel {
  return {
    id: "actor", name: "actor", origin: "generated", asset: null, rig, body: null, materials: [],
    parts: [{ id: "skin", name: "skin", geometry: { type: "mesh", mesh }, material: null, attachedBone: null, transform: null }],
  };
}

/** Draw a skin in a pose, and check it against what the engine makes of the same pose. */
function compare(mesh: IAutoMovieMesh, rig: IAutoMovieSkinRig, pose: IAutoMovieRigPose, weight: number): void {
  const built: IAutoMovieRenderModelObject = buildSceneModel(modelOf(mesh, rig));
  assert.deepEqual(prepareRebindableApplyPose(built, rig).apply(pose), []);
  built.object.updateMatrixWorld(true);

  const poser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(rig);
  const posed = poser.pose(pose);
  const weights: number[] = AutoMovieGeometryRigPoseOperations.prepareShapeWeights(mesh.targets!, poser)(posed);
  near(weights, [weight]);
  const bones = (frames: Float64Array) => AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, frames);
  const expected: Float64Array = AutoMovieGeometrySkinning.prepareSkinMeshInto(mesh, bones(poser.rest.frames))(
    bones(posed.frames), new Float64Array(mesh.positions.length), weights,
  );
  const drawn = built.parts.get("skin") as PosedSkinnedMesh;
  const point: THREE.Vector3 = new THREE.Vector3();
  for (let at: number = 0; at < expected.length; at += 3) {
    drawn.getVertexPosition(at / 3, point);
    near(point.toArray(), expected.subarray(at, at + 3), 1e-5);
    const rest: THREE.Vector3 = new THREE.Vector3().fromArray(mesh.positions as number[], at);
    assert.ok(point.distanceTo(rest) > 1e-3, `vertex ${at / 3} stayed at rest`);
  }
}

/** A tube rig without a skin, whose root stands 1 m high and is turned by a quarter about z. */
function bare() {
  const { rig } = createTubeRig();
  const skinRig: IAutoMovieSkinRig = { rig, root: { position: Y, rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 } } };
  const [hips, spine]: readonly [THREE.Bone, THREE.Bone] = [new THREE.Bone(), new THREE.Bone()];
  const object: THREE.Group = new THREE.Group();
  object.add(hips.add(spine));
  const writer: IRebindableApplyPose = prepareRebindableApplyPose(
    { object, bones: new Map<string, THREE.Object3D>([["hips", hips], ["spine", spine]]), parts: new Map() }, skinRig);
  return { skinRig, hips, spine, object, writer };
}

describe("prepareRebindableApplyPose", (): void => {
  test("carries the root link to the root of the pose, and keeps the scale and what holds the object", (): void => {
    const { hips, spine, object, writer: { apply } } = bare();
    const staged: THREE.Group = new THREE.Group();
    staged.position.set(8, -4, 2);
    staged.add(object);
    const values: IAutoMovieRigPose["values"] = [{ coordinate: { of: "spine", axis: "flexion" }, value: 90 }];
    apply({ root: { position: { x: 2, y: 1, z: -3 }, rotation: { x: 0, y: 1, z: 0, w: 0 } }, values });
    near(hips.getWorldPosition(new THREE.Vector3()).toArray(), [10, -3, -1]);
    near([Math.abs(hips.getWorldQuaternion(new THREE.Quaternion()).dot(new THREE.Quaternion(0, 1, 0, 0)))], [1]);
    // The spine hangs 1 m up the hips, whose own height is upright in the turned root of the pose.
    near(spine.getWorldPosition(new THREE.Vector3()).toArray(), [10, -2, -1]);

    object.scale.setScalar(2);
    apply({ root: null, values });
    near(object.getWorldPosition(new THREE.Vector3()).toArray(), [8, -4, 2]);
    assert.deepEqual([object.quaternion.toArray(), object.scale.toArray()], [[0, 0, 0, 1], [2, 2, 2]]);
    near(hips.position.toArray(), [0, 1, 0]);
    near([Math.abs(spine.quaternion.w)], [Math.SQRT1_2]);
  });

  test("draws a pose that the rig does not take whole, and tells what counts instead", (): void => {
    const { spine, writer: { apply } } = bare();
    const faults = apply({ root: null, values: [
      { coordinate: { of: "neck", axis: "flexion" }, value: 5 },
      { coordinate: { of: "spine", axis: "flexion" }, value: 90 },
    ] });
    assert.deepEqual(faults, [
      { reason: "name", coordinate: { of: "neck", axis: "flexion" }, value: 5, taken: null, least: null, most: null, unit: null },
    ]);
    near([Math.abs(spine.quaternion.w)], [Math.SQRT1_2]);
  });

  test("puts the links where the rig of another shape has them", (): void => {
    const { skinRig, spine, writer: { apply, rebind } } = bare();
    apply({ root: null, values: [] });
    near(spine.position.toArray(), [0, 1, 0]);
    const next: IAutoMovieSkinRig = { ...skinRig, rig: createTubeRig({ x: 0, y: 1.5, z: 0 }).rig };
    rebind(next, AutoMovieGeometryRigPoseOperations.prepareRigPoser(next));
    apply({ root: null, values: [] });
    near(spine.position.toArray(), [0, 1.5, 0]);
  });

  test("draws a skin with a spread twist and a target of two joint angles as the engine skins it", (): void => {
    const { rig, root } = createTubeRig({ x: 0, y: 1, z: 0.2 });
    const line = (source: number) => ({ points: [{ source: 0, output: 0 }, { source, output: 1 }] });
    compare({
      positions: [0.1, 1.0, 0.2, 0.1, 0.8, 0.2, 0.0, 0.9, 0.3], normals: null, uvs: null, indices: [0, 1, 2],
      skin: { joints: ["spine", "roll"], boneIndices: [1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0],
        weights: [1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0], method: "dual-quaternion" },
      targets: [{ name: "fold", positions: [0, 0.05, 0, 0, 0, 0, 0, 0.02, 0], normals: null, weight: { factors: [
        { coordinate: { of: "spine", axis: "abduction" }, curve: line(90) },
        { coordinate: { of: "spine", axis: "twist" }, curve: line(60) },
      ] } }],
    }, {
      rig: { ...rig, links: [...rig.links, { id: "roll", mass: null, solids: [] }],
        joints: [...rig.joints!, hang("roll", "spine", { x: 0, y: 0, z: 0 }, "turn", "turn", Y)] },
      root,
      twists: [{ follower: { of: "roll", axis: "turn" }, segment: "spine", parent: "hips", end: null, fraction: 0.5 }],
    }, { root: null, values: [
      { coordinate: { of: "spine", axis: "flexion" }, value: 25 },
      { coordinate: { of: "spine", axis: "abduction" }, value: 60 },
      { coordinate: { of: "spine", axis: "twist" }, value: 45 },
      // Two thirds of three quarters.
    ] }, 0.5);
  });

  test("draws links that follow another one or slide as the engine skins them", (): void => {
    const names: readonly string[] = ["hips", "head", "eye", "lid", "tongue", "tip"];
    compare({
      positions: [0.03, 1.71, 0.062, 0, 1.56, 0.03, 0, 1.56, 0.09], normals: null, uvs: null, indices: [0, 1, 2],
      skin: { joints: ["lid", "tongue", "tip"], boneIndices: [0, 0, 0, 0, 1, 0, 0, 0, 2, 1, 0, 0],
        weights: [1, 0, 0, 0, 1, 0, 0, 0, 0.75, 0.25, 0, 0] },
      targets: [{ name: "lidFold", positions: [0, -0.002, 0.001, 0, 0, 0, 0, 0, 0], normals: null, weight: { factors: [
        { coordinate: { of: "lid", axis: "flexion" }, curve: { points: [{ source: 0, output: 0 }, { source: 40, output: 1 }] } },
      ] } }],
    }, {
      rig: {
        type: "rig", id: "face",
        links: names.map((id) => ({ id, mass: null, solids: [] })),
        joints: [
          hang("head", "hips", { x: 0, y: 0.6, z: 0 }, "flexion", "turn", X),
          hang("eye", "head", { x: 0.03, y: 0.1, z: 0.05 }, "flexion", "turn", X),
          hang("lid", "head", { x: 0.03, y: 0.1, z: 0.05 }, "flexion", "turn", X),
          hang("tongue", "head", { x: 0, y: -0.04, z: 0.02 }, "out", "slide", Z),
          hang("tip", "tongue", { x: 0, y: 0, z: 0.05 }, "flexion", "turn", X),
        ],
        couplings: [{ type: "sum", id: "lid follows eye", range: { least: 0, most: 0 }, terms: [
          { coordinate: { of: "lid", axis: "flexion" }, factor: 1 }, { coordinate: { of: "eye", axis: "flexion" }, factor: -0.5 },
        ] }],
      },
      root: { position: Y, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }, { root: null, values: [
      { coordinate: { of: "eye", axis: "flexion" }, value: 40 },
      { coordinate: { of: "tongue", axis: "out" }, value: 0.006 },
      { coordinate: { of: "tip", axis: "flexion" }, value: 35 },
      // The 40 degrees of the eye give the lid 20, half of the weight of its fold.
    ] }, 0.5);
  });

  test("weighs targets on several pieces by their channels, and leaves one that no channel has", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const { geometry } = model.parts[0]!;
    assert.ok(geometry.type === "mesh");
    const line = { points: [{ source: 0, output: 0 }, { source: 1, output: 1 }] };
    // Rings of the tube far from each other become meshes of their own.
    const lift = (name: string, ring: number, weight?: IAutoMovieMeshMorphTarget["weight"]): IAutoMovieMeshMorphTarget => {
      const indices: number[] = Array.from({ length: 16 }, (_, side): number => 16 * ring + side);
      return { name, indices, positions: indices.flatMap((): number[] => [0, 0.01, 0]), normals: null, ...(weight && { weight }) };
    };
    geometry.mesh.targets = [
      lift("pucker", 3), lift("roll", 13), lift("free", 11),
      lift("both", 8, { factors: [{ coordinate: { of: "pucker" }, curve: line }, { coordinate: { of: "roll" }, curve: line }] }),
    ];
    const { rig, root } = createTubeRig();
    model.rig = { rig: { ...rig, channels: ["pucker", "roll"].map((id) => ({ id, unit: "share", range: null, rest: 0 }) as const) }, root };
    const built: IAutoMovieRenderModelObject = buildSceneModel(model);
    const { apply }: IRebindableApplyPose = prepareRebindableApplyPose(built, model.rig);
    const each = (name: string, visit: (influences: number[], index: number) => void): number => {
      let count: number = 0;
      built.object.traverse((node): void => {
        const { morphTargetDictionary, morphTargetInfluences } = node as THREE.Mesh;
        const index: number | undefined = morphTargetDictionary?.[name];
        if (index === undefined) return;
        ++count;
        visit(morphTargetInfluences!, index);
      });
      return count;
    };
    each("free", (influences, index): void => { influences[index] = 0.25; });
    for (const [pucker, roll] of [[1, 0.5], [0.5, 0.5], [1, 0]] as const) {
      apply({ root: null, values: [{ coordinate: { of: "pucker" }, value: pucker }, { coordinate: { of: "roll" }, value: roll }] });
      for (const [name, weight] of Object.entries({ pucker, roll, both: pucker * roll, free: 0.25 }))
        assert.ok(each(name, (influences, index): void => assert.equal(influences[index], weight, name)) > 0);
    }
  });
});
