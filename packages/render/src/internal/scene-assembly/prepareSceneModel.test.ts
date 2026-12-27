import { AutoMovieGeometryMath, AutoMovieGeometryRigPoseOperations, AutoMovieGeometrySkinning } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { type Material, Vector3 } from "three";

import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieResolvedBone,
  IAutoMovieRigAxis,
  IAutoMovieRigidTransform,
  IAutoMovieRigPose,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { bendTube } from "../test/render/bendTube";
import { createMorphRegionTubeModel } from "../test/render/createMorphRegionTubeModel";
import { DUAL_QUATERNION_DEFORMATION } from "../skeletal-pose/DUAL_QUATERNION_DEFORMATION";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import { buildSceneModel } from "./buildSceneModel";
import { isMorphRegionMesh } from "./isMorphRegionMesh";
import { prepareSceneModel } from "./prepareSceneModel";

const at = (x: number, y: number, z: number): IAutoMovieRigidTransform => ({
  position: { x, y, z },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
});

const turn = (id: string, x: number, y: number, z: number): IAutoMovieRigAxis => ({
  id,
  motion: "turn",
  direction: { x, y, z },
  range: null,
  rest: 0,
});

/** The arm turned about its three axes. */
function turnArm(flexion: number, abduction: number, twist: number): IAutoMovieRigPose {
  return {
    root: null,
    values: Object.entries({ flexion, abduction, twist }).map(([axis, value]) => ({
      coordinate: { of: "leftUpperArm", axis },
      value,
    })),
  };
}

/** What the geometry package places for the links of a rig, at rest and in a pose. */
function readBones(rig: IAutoMovieSkinRig, pose?: IAutoMovieRigPose): readonly IAutoMovieResolvedBone[] {
  const poser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(rig);
  const { frames } = pose === undefined ? poser.rest : poser.pose(pose);
  return AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, frames);
}

/** An arm whose skin also follows a link that takes half of the arm's twist back. */
function fixtureModel(): { model: IAutoMovieModel; rig: IAutoMovieSkinRig; mesh: IAutoMovieMesh } {
  const rig: IAutoMovieSkinRig = {
    root: at(0, 0, 0),
    rig: {
      type: "rig",
      id: "shared-rig",
      links: ["hips", "leftUpperArm", "leftUpperArmTwist"].map((id) => ({ id, mass: null, solids: [] })),
      joints: [
        {
          id: "leftUpperArm",
          parent: "hips",
          child: "leftUpperArm",
          frame: at(0, 1, 0.2),
          motion: {
            type: "axes",
            axes: [turn("flexion", 1, 0, 0), turn("abduction", 0, 0, 1), turn("twist", 0, 1, 0)],
          },
        },
        {
          id: "leftUpperArmTwist",
          parent: "leftUpperArm",
          child: "leftUpperArmTwist",
          frame: at(0, 0, 0),
          motion: { type: "axes", axes: [turn("roll", 0, 1, 0)] },
        },
      ],
    },
    twists: [
      {
        follower: { of: "leftUpperArmTwist", axis: "roll" },
        segment: "leftUpperArm",
        parent: "hips",
        end: null,
        fraction: 0.5,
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
      boneIndices: [1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0],
      weights: [1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0],
      method: "dual-quaternion",
    },
  };
  const model: IAutoMovieModel = {
    id: "shared-actor",
    name: "shared-actor",
    origin: "generated",
    asset: null,
    parts: [
      {
        id: "body",
        name: "body",
        geometry: { type: "mesh", mesh },
        material: null,
        attachedBone: null,
        transform: null,
      },
    ],
    rig,
    body: null,
    materials: [],
  };
  return { model, rig, mesh };
}

describe("prepareSceneModel multi-instance sharing and lifecycle (#3183)", (): void => {
  test("shares immutable geometry and material across instances while isolating skeletons and poses", (): void => {
    const { model, rig, mesh } = fixtureModel();
    const template = prepareSceneModel(model);
    const a = template.instantiate();
    const b = template.instantiate();
    assert.equal(template.liveInstanceCount, 2);

    const meshA = a.model.parts.get("body") as PosedSkinnedMesh;
    const meshB = b.model.parts.get("body") as PosedSkinnedMesh;
    // Immutable geometry and material are identical by reference; skeletons are distinct.
    assert.strictEqual(meshA.geometry, meshB.geometry);
    assert.strictEqual(meshA.material, meshB.material);
    assert.notStrictEqual(meshA.skeleton, meshB.skeleton);

    const poseA: IAutoMovieRigPose = turnArm(45, 30, 60);
    const poseB: IAutoMovieRigPose = turnArm(-20, 90, -40);
    a.applyPose(poseA);
    b.applyPose(poseB);
    a.model.object.updateMatrixWorld(true);
    b.model.object.updateMatrixWorld(true);

    // Verify CPU/GPU parity on both independent instances simultaneously.
    const skinInto = AutoMovieGeometrySkinning.prepareSkinMeshInto(mesh, readBones(rig));
    const outA = new Float64Array(mesh.positions.length);
    const outB = new Float64Array(mesh.positions.length);
    skinInto(readBones(rig, poseA), outA);
    skinInto(readBones(rig, poseB), outB);

    const ptA = new Vector3();
    const ptB = new Vector3();
    for (let v = 0; v < 3; ++v) {
      meshA.getVertexPosition(v, ptA);
      meshB.getVertexPosition(v, ptB);
      assert.ok(AutoMovieGeometryMath.hypot(ptA.x - outA[v * 3]!, ptA.y - outA[v * 3 + 1]!, ptA.z - outA[v * 3 + 2]!) < 1e-5);
      assert.ok(AutoMovieGeometryMath.hypot(ptB.x - outB[v * 3]!, ptB.y - outB[v * 3 + 1]!, ptB.z - outB[v * 3 + 2]!) < 1e-5);
      assert.ok(ptA.distanceTo(ptB) > 0.05);
    }

    // Disposing template while instances live is refused unless forced.
    assert.throws(() => template.dispose(), /remain live/);

    // Disposing A does not disturb B.
    a.dispose();
    assert.equal(a.disposed, true);
    assert.equal(template.liveInstanceCount, 1);
    assert.throws(() => a.applyPose(poseA), /disposed/);
    meshB.getVertexPosition(0, ptB);
    assert.ok(AutoMovieGeometryMath.hypot(ptB.x - outB[0]!, ptB.y - outB[1]!, ptB.z - outB[2]!) < 1e-5);

    b.dispose();
    assert.equal(template.liveInstanceCount, 0);
    template.dispose();
    assert.equal(template.disposed, true);
    assert.throws(() => template.instantiate(), /disposed/);
  });

  test("releases every resource of an instance and of its template although some refuse", (): void => {
    const template = prepareSceneModel(createMorphRegionTubeModel());
    const instances = [template.instantiate(), template.instantiate()];
    const failures: Error[] = [];
    const released: string[] = [];
    function refuse(name: string): never {
      const failure: Error = new Error(name);
      failures.push(failure);
      throw failure;
    }
    const parts: PosedSkinnedMesh[] = instances.map(
      ({ model }): PosedSkinnedMesh => model.parts.get("tube") as PosedSkinnedMesh,
    );
    parts.forEach(({ skeleton }, k: number): void => {
      const dispose: () => void = skeleton.dispose.bind(skeleton);
      skeleton.dispose = (): void => {
        dispose();
        released.push(`skeleton ${k}`);
        refuse(`skeleton ${k}`);
      };
    });
    const pieces: PosedSkinnedMesh[] = [parts[0]!, ...parts[0]!.children.filter(isMorphRegionMesh)];
    pieces.forEach(({ geometry }, k: number): void =>
      geometry.addEventListener("dispose", (): void => {
        released.push(`geometry ${k}`);
        if (k === 0) refuse("geometry 0");
      }));
    (parts[0]!.material as Material).addEventListener("dispose", (): void => void released.push("material"));

    assert.throws((): void => template.dispose(true), (error: unknown): boolean => {
      assert.ok(error instanceof AggregateError);
      assert.equal(error.errors.length, failures.length);
      failures.forEach((failure: Error, k: number): void => assert.equal(error.errors[k], failure));
      return true;
    });
    assert.deepEqual([...released].sort(), [
      ...pieces.map((_: PosedSkinnedMesh, k: number): string => `geometry ${k}`),
      "material", "skeleton 0", "skeleton 1",
    ]);
    assert.deepEqual([template.disposed, template.liveInstanceCount, ...instances.map(({ disposed }): boolean => disposed)], [true, 0, true, true]);
    // A second request releases nothing again.
    template.dispose(true);
    assert.equal(released.length, pieces.length + 3);
  });

  test("draws a model placed once as one placed many times", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const template = prepareSceneModel(model);
    const instance = template.instantiate();
    const built = buildSceneModel(model);
    const read = (part: PosedSkinnedMesh): unknown[] =>
      [part, ...part.children.filter(isMorphRegionMesh)].map((piece): unknown => ({
        attributes: Object.entries(piece.geometry.attributes).map(([name, { array }]): unknown => [name, [...array]]),
        bones: piece.skeleton.bones.map(({ name }): string => name),
        material: (piece.material as Material).customProgramCacheKey(),
        shadow: piece.customDepthMaterial?.customProgramCacheKey(),
        deformations: readVertexDeformations(piece),
      }));
    assert.deepEqual(
      read(built.parts.get("tube") as PosedSkinnedMesh),
      read(instance.model.parts.get("tube") as PosedSkinnedMesh),
    );
    assert.equal(built.object.userData.automovieMorphBytes, template.morphBytes);
    instance.dispose();
    template.dispose();
  });

  test("shares each morph region's geometry across instances, bound to each instance's skeleton", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const template = prepareSceneModel(model);
    const pieces = (instance: ReturnType<typeof template.instantiate>): PosedSkinnedMesh[] => {
      const part = instance.model.parts.get("tube") as PosedSkinnedMesh;
      return [part, ...part.children.filter(isMorphRegionMesh)];
    };
    const a = template.instantiate();
    const b = template.instantiate();
    const [first, second] = [pieces(a), pieces(b)];
    assert.deepEqual(
      first.map((piece: PosedSkinnedMesh): string[] => Object.keys(piece.morphTargetDictionary ?? {})),
      [[], ["lower"], ["upper"]],
    );
    first.forEach((piece: PosedSkinnedMesh, k: number): void => {
      assert.strictEqual(piece.geometry, second[k]!.geometry);
      assert.notStrictEqual(piece, second[k]);
      assert.strictEqual(piece.skeleton, first[0]!.skeleton);
      assert.strictEqual(second[k]!.skeleton, second[0]!.skeleton);
      assert.ok(readVertexDeformations(piece).includes(DUAL_QUATERNION_DEFORMATION));
    });
    assert.notStrictEqual(first[0]!.skeleton, second[0]!.skeleton);

    a.applyPose(bendTube(30));
    assert.deepEqual(
      [first, second].map((meshes: PosedSkinnedMesh[]): number[] =>
        meshes.slice(1).map((piece: PosedSkinnedMesh): number => piece.morphTargetInfluences![0]!),
      ),
      [
        [0.5, 1 / 3],
        [0, 0],
      ],
    );
    a.dispose();
    b.dispose();
    template.dispose();
  });

  test("normalizes unnormalized 4-slot and 8-slot skin weights to match buildSceneModel without mutating caller buffers", (): void => {
    const { model: baseModel, rig } = fixtureModel();
    const callerWeights4: Float32Array = new Float32Array([
      2, 0, 0, 0,
      0, 4, 0, 0,
      3, 3, 0, 0,
    ]);
    const originalCopy4: Float32Array = callerWeights4.slice();
    const basePart = baseModel.parts[0]!;
    assert.equal(basePart.geometry.type, "mesh");
    const mesh4: IAutoMovieMesh = {
      ...basePart.geometry.mesh,
      skin: {
        ...basePart.geometry.mesh.skin!,
        weights: callerWeights4,
      },
    };
    const model4: IAutoMovieModel = {
      ...baseModel,
      parts: [{ ...basePart, geometry: { type: "mesh", mesh: mesh4 } }],
    };
    const prep4 = prepareSceneModel(model4);
    const inst4 = prep4.instantiate();
    const built4 = buildSceneModel({
      ...model4,
      parts: [
        {
          ...basePart,
          geometry: {
            type: "mesh",
            mesh: { ...mesh4, skin: { ...mesh4.skin!, weights: originalCopy4.slice() } },
          },
        },
      ],
    });
    const bMesh = built4.parts.get("body") as PosedSkinnedMesh;
    try {
      // Caller-owned Float32Array stayed untouched by copy-on-write normalization.
      assert.deepEqual(Array.from(callerWeights4), Array.from(originalCopy4));
      const pMesh = inst4.model.parts.get("body") as PosedSkinnedMesh;
      const wPrep = pMesh.geometry.getAttribute("skinWeight");
      const wBuilt = bMesh.geometry.getAttribute("skinWeight");
      for (let i: number = 0; i < wPrep.count; ++i) {
        assert.ok(Math.abs(wPrep.getX(i) - wBuilt.getX(i)) < 1e-6);
        assert.ok(Math.abs(wPrep.getY(i) - wBuilt.getY(i)) < 1e-6);
        assert.ok(Math.abs(wPrep.getZ(i) - wBuilt.getZ(i)) < 1e-6);
        assert.ok(Math.abs(wPrep.getW(i) - wBuilt.getW(i)) < 1e-6);
      }
      const pose: IAutoMovieRigPose = turnArm(40, 25, 50);
      inst4.applyPose(pose);
      inst4.model.object.updateMatrixWorld(true);
      const pt: Vector3 = pMesh.getVertexPosition(2, new Vector3());
      const normalizedMesh4: IAutoMovieMesh = {
        ...mesh4,
        skin: {
          ...mesh4.skin!,
          weights: [1, 0, 0, 0, 0, 1, 0, 0, 0.5, 0.5, 0, 0],
        },
      };
      const out4 = new Float64Array(normalizedMesh4.positions.length);
      AutoMovieGeometrySkinning.prepareSkinMeshInto(normalizedMesh4, readBones(rig))(
        readBones(rig, pose),
        out4,
      );
      assert.ok(
        AutoMovieGeometryMath.hypot(pt.x - out4[6]!, pt.y - out4[7]!, pt.z - out4[8]!) < 1e-5,
      );
    } finally {
      inst4.dispose();
      prep4.dispose();
      bMesh.geometry.dispose();
      (bMesh.material as { dispose(): void }).dispose();
      bMesh.customDepthMaterial?.dispose();
      bMesh.customDistanceMaterial?.dispose();
      bMesh.skeleton.dispose();
    }

    // A wider skin normalizes over all its influences, the largest ones first.
    const mesh8: IAutoMovieMesh = {
      ...basePart.geometry.mesh,
      skin: {
        ...basePart.geometry.mesh.skin!,
        influences: 8,
        boneIndices: new Uint16Array([
          0, 1, 0, 0, 0, 0, 0, 0,
          0, 1, 0, 0, 0, 0, 0, 0,
          0, 1, 0, 0, 1, 0, 0, 0,
        ]),
        weights: new Float32Array([
          0, 0, 0, 0, 0, 0, 0, 0,
          1, 1, 0, 0, 1, 1, 0, 0,
          2, 2, 0, 0, 4, 0, 0, 0,
        ]),
      },
    };
    const prep8 = prepareSceneModel({
      ...baseModel,
      parts: [{ ...basePart, geometry: { type: "mesh", mesh: mesh8 } }],
    });
    const inst8 = prep8.instantiate();
    try {
      const m8 = inst8.model.parts.get("body") as PosedSkinnedMesh;
      const w0 = m8.geometry.getAttribute("skinWeight");
      // Vertex 0 (all zeros) falls back to slot 0 = 1.
      assert.equal(w0.getX(0), 1);
      // Vertex 1 (sum = 4) normalizes each 1 -> 0.25.
      assert.ok(Math.abs(w0.getX(1) - 0.25) < 1e-6);
      assert.ok(Math.abs(w0.getW(1) - 0.25) < 1e-6);
      // Vertex 2 (sum = 8) normalizes (2, 2, 4) -> (0.5, 0.25, 0.25).
      assert.ok(Math.abs(w0.getX(2) - 0.5) < 1e-6);
      assert.ok(Math.abs(w0.getY(2) - 0.25) < 1e-6);
      assert.ok(Math.abs(w0.getZ(2) - 0.25) < 1e-6);
    } finally {
      inst8.dispose();
      prep8.dispose();
    }
  });
});
