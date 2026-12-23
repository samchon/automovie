import { prepareRenderRig } from "../skeletal-pose/prepareRenderRig";
import { readRenderRig } from "../skeletal-pose/readRenderRig";
import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { type Material, Vector3 } from "three";

import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMoviePose,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { createMorphRegionTubeModel } from "../test/render/createMorphRegionTubeModel";
import { DUAL_QUATERNION_DEFORMATION } from "../skeletal-pose/DUAL_QUATERNION_DEFORMATION";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import { buildSceneModel } from "./buildSceneModel";
import { isMorphRegionMesh } from "./isMorphRegionMesh";
import { prepareSceneModel } from "./prepareSceneModel";

const IDENTITY: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

function fixtureModel(): { model: IAutoMovieModel; skeleton: IAutoMovieSkeleton; mesh: IAutoMovieMesh } {
  const skeleton: IAutoMovieSkeleton = {
    id: "shared-rig",
    bones: [
      { bone: "hips", parent: null, constraint: null, rest: IDENTITY },
      {
        bone: "leftUpperArm",
        parent: "hips",
        constraint: null,
        rest: { ...IDENTITY, translation: { x: 0, y: 1, z: 0.2 } },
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
          rest: IDENTITY,
          rollAxis: "y",
          weight: -0.5,
        },
      ],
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
    skeleton,
    body: null,
    materials: [],
  };
  return { model, skeleton, mesh };
}

describe("prepareSceneModel multi-instance sharing and lifecycle (#3183)", (): void => {
  test("shares immutable geometry and material across instances while isolating skeletons and poses", (): void => {
    const { model, skeleton, mesh } = fixtureModel();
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

    const poseA: IAutoMoviePose = {
      skeleton: skeleton.id,
      root: null,
      joints: [{ bone: "leftUpperArm", flexion: 45, abduction: 30, twist: 60 }],
    };
    const poseB: IAutoMoviePose = {
      skeleton: skeleton.id,
      root: null,
      joints: [{ bone: "leftUpperArm", flexion: -20, abduction: 90, twist: -40 }],
    };
    a.applyPose(poseA);
    b.applyPose(poseB);
    a.model.object.updateMatrixWorld(true);
    b.model.object.updateMatrixWorld(true);

    // Verify CPU/GPU parity on both independent instances simultaneously.
    const rig = prepareRenderRig({ skeleton: skeleton });
    const rest = readRenderRig(rig, { pose: { skeleton: skeleton.id, root: null, joints: [] } }).bones;
    const skinInto = AutoMovieGeometrySkinning.prepareSkinMeshInto(mesh, rest);
    const outA = new Float64Array(mesh.positions.length);
    const outB = new Float64Array(mesh.positions.length);
    skinInto(readRenderRig(rig, { pose: poseA }).bones, outA);
    skinInto(readRenderRig(rig, { pose: poseB }).bones, outB);

    const ptA = new Vector3();
    const ptB = new Vector3();
    for (let v = 0; v < 3; ++v) {
      meshA.getVertexPosition(v, ptA);
      meshB.getVertexPosition(v, ptB);
      assert.ok(Math.hypot(ptA.x - outA[v * 3]!, ptA.y - outA[v * 3 + 1]!, ptA.z - outA[v * 3 + 2]!) < 1e-5);
      assert.ok(Math.hypot(ptB.x - outB[v * 3]!, ptB.y - outB[v * 3 + 1]!, ptB.z - outB[v * 3 + 2]!) < 1e-5);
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
    assert.ok(Math.hypot(ptB.x - outB[0]!, ptB.y - outB[1]!, ptB.z - outB[2]!) < 1e-5);

    b.dispose();
    assert.equal(template.liveInstanceCount, 0);
    template.dispose();
    assert.equal(template.disposed, true);
    assert.throws(() => template.instantiate(), /disposed/);
  });

  test("a sample moves the joints its visemes, its expression and its gaze are bound to, and a pose only its own", (): void => {
    const rest: IAutoMovieTransform = { ...IDENTITY, translation: { x: 0, y: 0.1, z: 0 } };
    const { model, skeleton } = fixtureModel();
    const template = prepareSceneModel({
      ...model,
      skeleton: {
        ...skeleton,
        bones: [
          ...skeleton.bones,
          { bone: "jaw", parent: "hips", constraint: null, rest },
          { bone: "leftEye", parent: "hips", constraint: null, rest },
        ],
      },
      visemeJoints: [{ viseme: "aa", joint: "jaw", flexion: 20, abduction: 0, twist: 0 }],
      expressionJoints: [{ channel: "jawLeft", joint: "jaw", flexion: 0, abduction: 0, twist: 4 }],
      lookAt: { type: "bone", horizontalInner: 30, horizontalOuter: 30, verticalDown: 30, verticalUp: 30 },
    });
    const instance = template.instantiate();
    const pose: IAutoMoviePose = {
      skeleton: skeleton.id,
      root: null,
      joints: [{ bone: "leftUpperArm", flexion: 45, abduction: 0, twist: 0 }],
    };
    function turn(bone: "jaw" | "leftEye" | "leftUpperArm"): number {
      return 2 * Math.acos(Math.min(1, Math.abs(instance.model.bones.get(bone)!.quaternion.w))) * 180 / Math.PI;
    }
    const near = (value: number, expected: number): void => assert.ok(Math.abs(value - expected) < 1e-4, `${value}`);

    instance.applySample({ pose, expression: null, visemes: { aa: 1 } });
    near(turn("jaw"), 20);
    near(turn("leftUpperArm"), 45);
    near(turn("leftEye"), 0);

    // A soft voice opens the jaw less, and a gaze turns the eye.
    instance.applySample({
      pose,
      expression: { preset: "neutral", intensity: 1, blendshapes: [{ channel: "eyeLookDownLeft", weight: 1 }] },
      visemes: { aa: 1 },
      voiceEffort: 0.5,
    });
    near(turn("jaw"), 10);
    near(turn("leftEye"), 30);

    instance.applySample({
      pose, expression: { preset: "neutral", intensity: 1, blendshapes: [{ channel: "jawLeft", weight: 1 }] },
    });
    near(turn("jaw"), 4);
    near(turn("leftEye"), 0);

    instance.applyPose(pose);
    near(turn("jaw"), 0);
    near(turn("leftUpperArm"), 45);
    instance.dispose();
    assert.throws(() => instance.applySample({ pose, expression: null }), /disposed/);
    template.dispose();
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

    const pose: IAutoMoviePose = {
      skeleton: "tube-rig",
      root: null,
      joints: [{ bone: "spine", flexion: 30, abduction: null, twist: null }],
    };
    a.applyPose(pose);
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
    const { model: baseModel, skeleton } = fixtureModel();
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
      const pose: IAutoMoviePose = {
        skeleton: skeleton.id,
        root: null,
        joints: [{ bone: "leftUpperArm", flexion: 40, abduction: 25, twist: 50 }],
      };
      inst4.applyPose(pose);
      inst4.model.object.updateMatrixWorld(true);
      const pt: Vector3 = pMesh.getVertexPosition(2, new Vector3());
      const rig4 = prepareRenderRig({ skeleton: skeleton });
      const rest4 = readRenderRig(rig4, { pose: { skeleton: skeleton.id, root: null, joints: [] } }).bones;
      const normalizedMesh4: IAutoMovieMesh = {
        ...mesh4,
        skin: {
          ...mesh4.skin!,
          weights: [1, 0, 0, 0, 0, 1, 0, 0, 0.5, 0.5, 0, 0],
        },
      };
      const out4 = new Float64Array(normalizedMesh4.positions.length);
      AutoMovieGeometrySkinning.prepareSkinMeshInto(normalizedMesh4, rest4)(
        readRenderRig(rig4, { pose: pose }).bones,
        out4,
      );
      assert.ok(
        Math.hypot(pt.x - out4[6]!, pt.y - out4[7]!, pt.z - out4[8]!) < 1e-5,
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

    // Eight-slot skin weights normalize across both skinWeight and skinWeight1.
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
      const w1 = m8.geometry.getAttribute("skinWeight1");
      // Vertex 0 (all zeros) falls back to slot 0 = 1.
      assert.equal(w0.getX(0), 1);
      assert.equal(w1.getX(0), 0);
      // Vertex 1 (sum = 4) normalizes each 1 -> 0.25.
      assert.ok(Math.abs(w0.getX(1) - 0.25) < 1e-6);
      assert.ok(Math.abs(w1.getX(1) - 0.25) < 1e-6);
      // Vertex 2 (sum = 8) normalizes (2,2,0,0 | 4,0,0,0) -> (0.25,0.25,0,0 | 0.5,0,0,0).
      assert.ok(Math.abs(w0.getX(2) - 0.25) < 1e-6);
      assert.ok(Math.abs(w0.getY(2) - 0.25) < 1e-6);
      assert.ok(Math.abs(w1.getX(2) - 0.5) < 1e-6);
    } finally {
      inst8.dispose();
      prep8.dispose();
    }
  });
});
