import {
  AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import { prepareRenderRig } from "./prepareRenderRig";
import { readRenderRig } from "./readRenderRig";
import assert from "node:assert/strict";

import type {
  IAutoMovieExpression,
  IAutoMovieGeometry,
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import * as THREE from "three";
import { test } from "vitest";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { buildSceneModel } from "../scene-assembly/buildSceneModel";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { createMorphRegionTubeModel } from "../test/render/createMorphRegionTubeModel";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { applySceneExpression } from "./applySceneExpression";
import { createPlayer } from "./createPlayer";
import type { IPlayer } from "./IPlayer";
import { prepareApplyPose } from "./prepareApplyPose";
import { updatePlayer } from "./updatePlayer";

test("a template reconstructs a driven skin even without contact regions", (): void => {
  const model: IAutoMovieModel = createMorphRegionTubeModel();
  const geometry: IAutoMovieGeometry = model.parts[0]!.geometry;
  assert.equal(geometry.type, "mesh");
  geometry.mesh.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };
  const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
  const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
  const neutral: IAutoMoviePose = { skeleton: model.skeleton!.id, root: null, joints: [] };
  const moved: number[] = [];
  function observe(_ms: number, regions: number, vertices: number): void {
    assert.equal(regions, 0);
    moved.push(vertices);
  }
  try {
    instance.applyPose({
      ...neutral,
      joints: [{ bone: "spine", flexion: 150, abduction: null, twist: null }],
    }, observe);
    instance.applyPose(neutral, observe);
    assert.equal(moved.length, 2);
    assert.ok(moved[0]! > 0 && moved[0]! <= 3 * 16);
    assert.equal(moved[1], 0);
  } finally {
    instance.dispose();
    prepared.dispose(true);
  }
});

test("a folded polygon skin projects its driven rings independently and clears on return", (): void => {
  const model: IAutoMovieModel = createMorphRegionTubeModel();
  const geometry: IAutoMovieGeometry = model.parts[0]!.geometry;
  assert.equal(geometry.type, "mesh");
  const mesh: IAutoMovieMesh = geometry.mesh;
  const skeleton: IAutoMovieSkeleton = model.skeleton!;
  // Expression and speech move rings on opposite sides of the hinge.
  // Both weights must be present in one field query.
  function shift(name: string, ring: number, distance: number): IAutoMovieMeshMorphTarget {
    const indices: number[] = Array.from(
      { length: 16 }, (_: unknown, i: number): number => 16 * ring + i,
    );
    return { name, indices, positions: indices.flatMap((): number[] => [distance, 0, 0]), normals: null };
  }
  mesh.targets!.push(
    shift("mouthSmileLeft", 7, 0.04),
    shift("viseme_aa", 9, 0.03),
  );
  const vertexRegions: number[] = Array.from(
    { length: mesh.positions.length / 3 },
    (_: unknown, i: number): number => (i < 16 * 8 ? 0 : i >= 16 * 9 ? 1 : -1),
  );
  const regions: IAutoMovieImplicitRegion[] = [0, 1].map(
    (r: number): IAutoMovieImplicitRegion => {
      const members: number[] = vertexRegions.flatMap(
        (v: number, i: number): number[] => (v === r ? [i] : []),
      );
      const field: IAutoMovieImplicitRegion | null =
        AutoMovieGeometryImplicitSkinning.fitRegion(
          mesh.positions,
          mesh.normals!,
          members,
          [0, r, 0, 0, r + 1, 0],
          [r === 1, r === 0],
          40,
        );
      assert.ok(field);
      return field;
    },
  );
  mesh.contact = {
    regions,
    vertexRegions,
    carriers: ["hips", "spine"],
    pairs: [[0, 1]],
    clearance: 0.00025,
  };
  const neutral: IAutoMoviePose = {
    skeleton: skeleton.id,
    root: null,
    joints: [],
  };
  const bent: IAutoMoviePose = {
    ...neutral,
    joints: [{ bone: "spine", flexion: 150, abduction: null, twist: null }],
  };
  const rig = prepareRenderRig({ skeleton: skeleton });
  const rest: readonly IAutoMovieResolvedBone[] = readRenderRig(rig, { pose: neutral }).bones;
  const posed: readonly IAutoMovieResolvedBone[] = readRenderRig(rig, { pose: bent }).bones;
  const weights: (number | undefined)[] =
    AutoMovieGeometrySkinning.prepareMorphTargetWeights(mesh.targets!)(bent);
  weights[2] = 0.5;
  weights[3] = 1;
  const expected: Float64Array = AutoMovieGeometrySkinning.prepareSkinMeshInto(
    mesh,
    rest,
  )(posed, new Float64Array(mesh.positions.length), weights);
  const projection: AutoMovieGeometryImplicitSkinning.IProjection =
    AutoMovieGeometryImplicitSkinning.prepareContact({
      ...mesh.contact,
      carriers: [0, 1],
      restBones: rest,
      restPositions: mesh.positions,
      indices: mesh.indices,
      restNormals: mesh.normals,
    })(posed, expected);
  assert.ok(projection.vertices.length > 0);
  projection.vertices.forEach((v: number, i: number): void => {
    for (let k: number = 0; k < 3; ++k)
      expected[3 * v + k] =
        expected[3 * v + k]! + projection.shifts[3 * i + k]!;
  });
  function compare(
    built: IAutoMovieRenderModelObject,
    positions: ArrayLike<number>,
  ): void {
    built.object.updateMatrixWorld(true);
    const point: THREE.Vector3 = new THREE.Vector3();
    const seen: Set<number> = new Set();
    built.object.traverse((piece: THREE.Object3D): void => {
      if (!isAutoMovieSkinnedMesh(piece)) return;
      const map: Int32Array = piece.geometry.userData.automovieSourceVertices;
      map.forEach((v: number, local: number): void => {
        seen.add(v);
        piece.getVertexPosition(local, point);
        assert.ok(
          point.distanceTo(new THREE.Vector3().fromArray(positions, 3 * v)) <=
            1e-6,
          `vertex ${v}`,
        );
      });
    });
    assert.equal(seen.size, positions.length / 3);
  }
  const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
  const first: IAutoMovieRenderModelInstance = prepared.instantiate();
  const other: IAutoMovieRenderModelInstance = prepared.instantiate();
  const direct: IAutoMovieRenderModelObject = buildSceneModel(model);
  const apply: ReturnType<typeof prepareApplyPose> = prepareApplyPose(
    direct,
    skeleton,
  );
  const expression: IAutoMovieExpression = {
    preset: "neutral",
    intensity: 0,
    blendshapes: [{ channel: "mouthSmileLeft", weight: 0.5 }],
  };
  const player: IPlayer = createPlayer(other.model, skeleton, {
    id: "speak",
    skeleton: skeleton.id,
    duration: 1,
    loop: "none",
    keyframes: [
      { time: 0, pose: bent, expression, easing: "linear", bezier: null },
      { time: 1, pose: neutral, expression: null, easing: "linear", bezier: null },
    ],
  }, undefined, false, undefined);
  try {
    applySceneExpression(first.model, expression, { aa: 1 });
    let updates: number = 0;
    first.applyPose(
      bent,
      (_elapsed: number, regions: number, moved: number): void => {
        ++updates;
        assert.equal(regions, 2);
        assert.equal(moved, projection.vertices.length);
      },
    );
    assert.equal(updates, 1);
    compare(first.model, expected);
    compare(other.model, mesh.positions);
    applySceneExpression(direct, expression, { aa: 1 });
    apply(bent);
    compare(direct, expected);
    updatePlayer(player, 0, { aa: 1 });
    applySceneExpression(first.model, null);
    first.applyPose(neutral);
    compare(first.model, mesh.positions);
    first.dispose();
    compare(other.model, expected);
    updatePlayer(player, 1);
    compare(other.model, mesh.positions);
    applySceneExpression(direct, null);
    apply(neutral);
    compare(direct, mesh.positions);
  } finally {
    prepared.dispose(true);
    direct.object.traverse((piece: THREE.Object3D): void => {
      if (!isAutoMovieSkinnedMesh(piece)) return;
      piece.geometry.dispose();
      piece.skeleton.dispose();
      for (const material of Array.isArray(piece.material)
        ? piece.material
        : [piece.material])
        material.dispose();
      piece.customDepthMaterial?.dispose();
      piece.customDistanceMaterial?.dispose();
    });
  }
});

test("refreshes contact projector on morphDeltas, bone-local rigid transport and radial scaling without HRBF rebake (#5154)", (): void => {
  function buildContactTubeModel(
    smileShift: number,
    visemeShift: number,
    spineY: number,
    scaleXZ: number,
    liftY: number,
  ): IAutoMovieModel {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const geometry: IAutoMovieGeometry = model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    const positions: number[] = Array.from(mesh.positions);
    for (let v: number = 0; v < positions.length; v += 3) {
      positions[v] = positions[v]! * scaleXZ;
      positions[v + 1] =
        positions[v + 1]! + liftY + (positions[v + 1]! >= 1 ? spineY - 1 : 0);
      positions[v + 2] = positions[v + 2]! * scaleXZ;
    }
    mesh.positions = positions;
    model.skeleton!.bones[1]!.rest = {
      translation: { x: 0, y: spineY, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
    function shift(
      name: string,
      ring: number,
      distance: number,
    ): IAutoMovieMeshMorphTarget {
      const indices: number[] = Array.from(
        { length: 16 },
        (_: unknown, i: number): number => 16 * ring + i,
      );
      return {
        name,
        indices,
        positions: indices.flatMap((): number[] => [distance, 0, 0]),
        normals: null,
      };
    }
    mesh.targets!.push(
      shift("mouthSmileLeft", 7, smileShift),
      shift("viseme_aa", 9, visemeShift),
    );
    const vertexRegions: number[] = Array.from(
      { length: mesh.positions.length / 3 },
      (_: unknown, i: number): number => (i < 16 * 8 ? 0 : i >= 16 * 9 ? 1 : -1),
    );
    const regions: IAutoMovieImplicitRegion[] = [0, 1].map(
      (r: number): IAutoMovieImplicitRegion => {
        const members: number[] = vertexRegions.flatMap(
          (v: number, i: number): number[] => (v === r ? [i] : []),
        );
        const y0: number = r === 0 ? liftY : spineY + liftY;
        const field: IAutoMovieImplicitRegion | null =
          AutoMovieGeometryImplicitSkinning.fitRegion(
            mesh.positions,
            mesh.normals!,
            members,
            [0, y0, 0, 0, y0 + 1, 0],
            [r === 1, r === 0],
            40,
          );
        assert.ok(field);
        return field;
      },
    );
    mesh.contact = {
      regions,
      vertexRegions,
      carriers: ["hips", "spine"],
      pairs: [[0, 1]],
      clearance: 0.00025,
    };
    return model;
  }

  function compareInstances(
    actual: IAutoMovieRenderModelInstance,
    expected: IAutoMovieRenderModelInstance,
    tolerance: number,
    label: string,
  ): void {
    actual.model.object.updateMatrixWorld(true);
    expected.model.object.updateMatrixWorld(true);
    const pa: THREE.Vector3 = new THREE.Vector3();
    const pe: THREE.Vector3 = new THREE.Vector3();
    const actualByVertex: Map<number, THREE.Vector3> = new Map();
    const expectedByVertex: Map<number, THREE.Vector3> = new Map();
    actual.model.object.traverse((piece: THREE.Object3D): void => {
      if (!isAutoMovieSkinnedMesh(piece)) return;
      const map: Int32Array = piece.geometry.userData.automovieSourceVertices;
      for (let local: number = 0; local < map.length; ++local) {
        piece.getVertexPosition(local, pa);
        actualByVertex.set(map[local]!, pa.clone());
      }
    });
    expected.model.object.traverse((piece: THREE.Object3D): void => {
      if (!isAutoMovieSkinnedMesh(piece)) return;
      const map: Int32Array = piece.geometry.userData.automovieSourceVertices;
      for (let local: number = 0; local < map.length; ++local) {
        piece.getVertexPosition(local, pe);
        expectedByVertex.set(map[local]!, pe.clone());
      }
    });
    assert.equal(actualByVertex.size, expectedByVertex.size);
    for (const [v, point] of actualByVertex) {
      const ref: THREE.Vector3 = expectedByVertex.get(v)!;
      assert.ok(
        point.distanceTo(ref) <= tolerance,
        `${label} vertex ${v}: ${point.distanceTo(ref)}`,
      );
    }
  }

  const baseModel: IAutoMovieModel = buildContactTubeModel(0.04, 0.03, 1, 1, 0);
  const morphRefModel: IAutoMovieModel = buildContactTubeModel(
    0.07,
    0.05,
    1,
    1,
    0,
  );
  const rigidRefModel: IAutoMovieModel = buildContactTubeModel(
    0.04,
    0.03,
    1.15,
    1,
    0,
  );

  const baseTemplate: IAutoMovieRenderPreparedModel =
    prepareSceneModel(baseModel);
  const liveMorph: IAutoMovieRenderModelInstance = baseTemplate.instantiate();
  const liveRigid: IAutoMovieRenderModelInstance = baseTemplate.instantiate();
  const liveScaled: IAutoMovieRenderModelInstance = baseTemplate.instantiate();
  const sibling: IAutoMovieRenderModelInstance = baseTemplate.instantiate();
  const morphRefTemplate: IAutoMovieRenderPreparedModel =
    prepareSceneModel(morphRefModel);
  const morphRef: IAutoMovieRenderModelInstance =
    morphRefTemplate.instantiate();
  const rigidRefTemplate: IAutoMovieRenderPreparedModel =
    prepareSceneModel(rigidRefModel);
  const rigidRef: IAutoMovieRenderModelInstance =
    rigidRefTemplate.instantiate();

  const skeleton: IAutoMovieSkeleton = baseModel.skeleton!;
  const neutral: IAutoMoviePose = {
    skeleton: skeleton.id,
    root: null,
    joints: [],
  };
  const bent: IAutoMoviePose = {
    ...neutral,
    joints: [{ bone: "spine", flexion: 150, abduction: null, twist: null }],
  };
  const expression: IAutoMovieExpression = {
    preset: "neutral",
    intensity: 0,
    blendshapes: [{ channel: "mouthSmileLeft", weight: 0.5 }],
  };

  try {
    // 1. Contact mesh after sparse morphDeltas update + scratch clobbering.
    const ring7: number[] = Array.from(
      { length: 16 },
      (_: unknown, i: number): number => 16 * 7 + i,
    );
    const ring9: number[] = Array.from(
      { length: 16 },
      (_: unknown, i: number): number => 16 * 9 + i,
    );
    const smileScratch: Float32Array = Float32Array.from(
      ring7.flatMap((): number[] => [0.07, 0, 0]),
    );
    const visemeScratch: Float32Array = Float32Array.from(
      ring9.flatMap((): number[] => [0.05, 0, 0]),
    );
    liveMorph.applyShape({
      morphDeltas: new Map([
        [
          "tube",
          [
            {
              name: "mouthSmileLeft",
              indices: ring7,
              positions: smileScratch,
              normals: null,
            },
            {
              name: "viseme_aa",
              indices: ring9,
              positions: visemeScratch,
              normals: null,
            },
          ],
        ],
      ]),
    });
    smileScratch.fill(999);
    visemeScratch.fill(-999);

    applySceneExpression(liveMorph.model, expression, { aa: 1 });
    applySceneExpression(morphRef.model, expression, { aa: 1 });
    liveMorph.applyPose(bent);
    morphRef.applyPose(bent);
    compareInstances(liveMorph, morphRef, 1e-6, "contact-morph-deltas");

    // 2. Bone-local rigid transport of spine + region 1 without HRBF re-bake.
    const rigidGeo: IAutoMovieGeometry = rigidRefModel.parts[0]!.geometry;
    assert.equal(rigidGeo.type, "mesh");
    liveRigid.applyShape({
      positions: new Map([["tube", rigidGeo.mesh.positions]]),
      normals: new Map([["tube", rigidGeo.mesh.normals!]]),
      restTransforms: {
        spine: {
          translation: { x: 0, y: 1.15, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    });
    let neutralMoved: number = -1;
    liveRigid.applyPose(
      neutral,
      (_ms: number, _regions: number, vertices: number): void => {
        neutralMoved = vertices;
      },
    );
    assert.equal(neutralMoved, 0);
    liveRigid.applyPose(bent);
    rigidRef.applyPose(bent);
    compareInstances(liveRigid, rigidRef, 1e-6, "contact-rigid-transport");

    // 3. Bone-local radial widening + lift without HRBF re-bake: neutral skips
    //    overlapping work cleanly, bent projects active contact, and neutral
    //    restores the widened shape cleanly.
    const baseGeo: IAutoMovieGeometry = baseModel.parts[0]!.geometry;
    assert.equal(baseGeo.type, "mesh");
    const widened: number[] = Array.from(baseGeo.mesh.positions);
    for (let v: number = 0; v < widened.length; v += 3) {
      widened[v] = widened[v]! * 1.5;
      widened[v + 1] = widened[v + 1]! + 0.1;
      widened[v + 2] = widened[v + 2]! * 1.5;
    }
    liveScaled.applyShape({ positions: new Map([["tube", widened]]) });
    let scaledNeutralRegions: number = -1;
    let scaledNeutralMoved: number = -1;
    liveScaled.applyPose(
      neutral,
      (_ms: number, regions: number, vertices: number): void => {
        scaledNeutralRegions = regions;
        scaledNeutralMoved = vertices;
      },
    );
    assert.equal(scaledNeutralRegions, 0);
    assert.equal(scaledNeutralMoved, 0);
    let scaledBentMoved: number = 0;
    liveScaled.applyPose(
      bent,
      (_ms: number, regions: number, vertices: number): void => {
        assert.equal(regions, 2);
        scaledBentMoved = vertices;
      },
    );
    assert.ok(scaledBentMoved > 0);
    let returnNeutralRegions: number = -1;
    let returnNeutralMoved: number = -1;
    liveScaled.applyPose(
      neutral,
      (_ms: number, regions: number, vertices: number): void => {
        returnNeutralRegions = regions;
        returnNeutralMoved = vertices;
      },
    );
    assert.equal(returnNeutralRegions, 0);
    assert.equal(returnNeutralMoved, 0);
    liveScaled.model.object.updateMatrixWorld(true);
    const point: THREE.Vector3 = new THREE.Vector3();
    liveScaled.model.object.traverse((piece: THREE.Object3D): void => {
      if (!isAutoMovieSkinnedMesh(piece)) return;
      const map: Int32Array = piece.geometry.userData.automovieSourceVertices;
      for (let local: number = 0; local < map.length; ++local) {
        piece.getVertexPosition(local, point);
        const v: number = map[local]!;
        assert.ok(
          point.distanceTo(new THREE.Vector3().fromArray(widened, 3 * v)) <=
            1e-5,
          `widened restore vertex ${v}`,
        );
      }
    });

    // Sibling remained isolated on the untouched template.
    sibling.applyPose(neutral);
    sibling.model.object.updateMatrixWorld(true);
    sibling.model.object.traverse((piece: THREE.Object3D): void => {
      if (!isAutoMovieSkinnedMesh(piece)) return;
      const map: Int32Array = piece.geometry.userData.automovieSourceVertices;
      for (let local: number = 0; local < map.length; ++local) {
        piece.getVertexPosition(local, point);
        const v: number = map[local]!;
        assert.ok(
          point.distanceTo(
            new THREE.Vector3().fromArray(baseGeo.mesh.positions, 3 * v),
          ) <= 1e-6,
          `sibling isolation vertex ${v}`,
        );
      }
    });
  } finally {
    liveMorph.dispose();
    liveRigid.dispose();
    liveScaled.dispose();
    sibling.dispose();
    morphRef.dispose();
    rigidRef.dispose();
    baseTemplate.dispose(true);
    morphRefTemplate.dispose(true);
    rigidRefTemplate.dispose(true);
  }
});

test("gates rest contact separation on exact transforms, clearance, morphs, strain, helpers and field-only obstacles", (): void => {
  function buildTubeWithContact(options?: {
    expressionShiftY?: number;
    restDrivenShiftY?: number;
    strain?: boolean;
    helper?: boolean;
    fieldOnlySecondRegion?: boolean;
    clearance?: number;
  }): IAutoMovieModel {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const geometry: IAutoMovieGeometry = model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    if (options?.strain)
      mesh.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };
    if (options?.helper) {
      model.skeleton!.helpers = [
        {
          bone: "tongueTip",
          parent: "spine",
          rest: {
            translation: { x: 0, y: 0.125, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
          constraint: {
            flexion: { min: -45, max: 45 },
            abduction: null,
            twist: null,
          },
          slide: {
            min: { x: -0.2, y: -0.2, z: -0.2 },
            max: { x: 0.2, y: 0.2, z: 0.2 },
          },
        },
      ];
    }
    const ring7: number[] = Array.from(
      { length: 16 },
      (_: unknown, i: number): number => 16 * 7 + i,
    );
    if (options?.expressionShiftY !== undefined) {
      mesh.targets!.push({
        name: "mouthSmileLeft",
        indices: ring7,
        positions: ring7.flatMap((v: number): number[] => [
          -0.5 * mesh.positions[3 * v]!,
          options.expressionShiftY!,
          -0.5 * mesh.positions[3 * v + 2]!,
        ]),
        normals: null,
      });
    }
    if (options?.restDrivenShiftY !== undefined) {
      mesh.targets!.push({
        name: "restActive",
        indices: ring7,
        positions: ring7.flatMap((): number[] => [
          0,
          options.restDrivenShiftY!,
          0,
        ]),
        normals: null,
        driver: {
          factors: [
            {
              type: "joint",
              bone: "spine",
              axis: "flexion",
              curve: {
                points: [
                  { source: 0, output: 1 },
                  { source: 10, output: 0 },
                ],
              },
            },
          ],
        },
      });
    }
    const fullRegions: number[] = Array.from(
      { length: mesh.positions.length / 3 },
      (_: unknown, i: number): number => (i < 16 * 8 ? 0 : i >= 16 * 9 ? 1 : -1),
    );
    const regions: IAutoMovieImplicitRegion[] = [0, 1].map(
      (r: number): IAutoMovieImplicitRegion => {
        const members: number[] = fullRegions.flatMap(
          (v: number, i: number): number[] => (v === r ? [i] : []),
        );
        const field: IAutoMovieImplicitRegion | null =
          AutoMovieGeometryImplicitSkinning.fitRegion(
            mesh.positions,
            mesh.normals!,
            members,
            [0, r, 0, 0, r + 1, 0],
            [r === 1, r === 0],
            40,
          );
        assert.ok(field);
        return field;
      },
    );
    const vertexRegions: number[] = options?.fieldOnlySecondRegion
      ? fullRegions.map((r: number): number => (r === 1 ? -1 : r))
      : fullRegions;
    mesh.contact = {
      regions,
      vertexRegions,
      carriers: ["hips", "spine"],
      pairs: [[0, 1]],
      clearance: options?.clearance ?? 0.00025,
    };
    return model;
  }

  function observePose(
    instance: IAutoMovieRenderModelInstance,
    pose: IAutoMoviePose,
  ): { regions: number; vertices: number } {
    let regions: number = -1;
    let vertices: number = -1;
    instance.applyPose(
      pose,
      (_ms: number, r: number, v: number): void => {
        regions = r;
        vertices = v;
      },
    );
    return { regions, vertices };
  }

  // 1. Expression deformation with empty pose.joints must not be skipped, and
  //    clearing the expression restores prior corrections and reports 0/0.
  {
    const model: IAutoMovieModel = buildTubeWithContact({
      expressionShiftY: 0.3,
    });
    const geo: IAutoMovieGeometry = model.parts[0]!.geometry;
    assert.equal(geo.type, "mesh");
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const neutral: IAutoMoviePose = {
      skeleton: model.skeleton!.id,
      root: null,
      joints: [],
    };
    const expression: IAutoMovieExpression = {
      preset: "neutral",
      intensity: 0,
      blendshapes: [{ channel: "mouthSmileLeft", weight: 1 }],
    };
    try {
      assert.deepEqual(observePose(instance, neutral), {
        regions: 0,
        vertices: 0,
      });
      applySceneExpression(instance.model, expression);
      const expressed: { regions: number; vertices: number } = observePose(
        instance,
        neutral,
      );
      assert.equal(expressed.regions, 2);
      assert.ok(expressed.vertices > 0);
      applySceneExpression(instance.model, null);
      assert.deepEqual(observePose(instance, neutral), {
        regions: 0,
        vertices: 0,
      });
      instance.model.object.updateMatrixWorld(true);
      const point: THREE.Vector3 = new THREE.Vector3();
      instance.model.object.traverse((piece: THREE.Object3D): void => {
        if (!isAutoMovieSkinnedMesh(piece)) return;
        const map: Int32Array = piece.geometry.userData.automovieSourceVertices;
        for (let local: number = 0; local < map.length; ++local) {
          piece.getVertexPosition(local, point);
          const v: number = map[local]!;
          assert.ok(
            point.distanceTo(
              new THREE.Vector3().fromArray(geo.mesh.positions, 3 * v),
            ) <= 1e-6,
            `cleared expression vertex ${v}`,
          );
        }
      });
    } finally {
      instance.dispose();
      prepared.dispose(true);
    }
  }

  // 2. Driven morph target active at rest (angle 0 -> output 1) must not skip.
  {
    const model: IAutoMovieModel = buildTubeWithContact({
      restDrivenShiftY: 0.01,
    });
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    try {
      assert.equal(
        observePose(instance, {
          skeleton: model.skeleton!.id,
          root: null,
          joints: [],
        }).regions,
        2,
      );
    } finally {
      instance.dispose();
      prepared.dispose(true);
    }
  }

  // 3. Strain mesh with contact regions must keep the full contact/strain path.
  {
    const model: IAutoMovieModel = buildTubeWithContact({ strain: true });
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    try {
      assert.deepEqual(
        observePose(instance, {
          skeleton: model.skeleton!.id,
          root: null,
          joints: [],
        }),
        { regions: 2, vertices: 0 },
      );
    } finally {
      instance.dispose();
      prepared.dispose(true);
    }
  }

  // 4. Active helper pose with empty pose.joints must not skip.
  {
    const model: IAutoMovieModel = buildTubeWithContact({ helper: true });
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    try {
      const neutral: IAutoMoviePose = {
        skeleton: model.skeleton!.id,
        root: null,
        joints: [],
      };
      assert.deepEqual(observePose(instance, neutral), {
        regions: 0,
        vertices: 0,
      });
      assert.equal(
        observePose(instance, {
          ...neutral,
          helpers: [
            {
              bone: "tongueTip",
              flexion: null,
              abduction: null,
              twist: null,
              translation: { x: 0, y: -0.05, z: 0 },
            },
          ],
        }).regions,
        2,
      );
    } finally {
      instance.dispose();
      prepared.dispose(true);
    }
  }

  // 5. Field-only obstacle (0 member vertices on region 1) must not skip.
  {
    const model: IAutoMovieModel = buildTubeWithContact({
      fieldOnlySecondRegion: true,
    });
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    try {
      assert.equal(
        observePose(instance, {
          skeleton: model.skeleton!.id,
          root: null,
          joints: [],
        }).regions,
        2,
      );
    } finally {
      instance.dispose();
      prepared.dispose(true);
    }
  }

  // 6. Exact 2 * clearance gap is touching (not separated), while strictly
  //    larger than 2 * clearance separates cleanly with sibling isolation.
  {
    // Power-of-two clearance keeps `1 ± clearance` and `± 2 * clearance`
    // bit-exact in binary64 so boundary equality has no rounding drift.
    const clearance: number = 1 / 4096;
    const model: IAutoMovieModel = buildTubeWithContact({ clearance });
    const geo: IAutoMovieGeometry = model.parts[0]!.geometry;
    assert.equal(geo.type, "mesh");
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const boundary: IAutoMovieRenderModelInstance = prepared.instantiate();
    const sibling: IAutoMovieRenderModelInstance = prepared.instantiate();
    const neutral: IAutoMoviePose = {
      skeleton: model.skeleton!.id,
      root: null,
      joints: [],
    };
    const bent: IAutoMoviePose = {
      ...neutral,
      joints: [{ bone: "spine", flexion: 150, abduction: null, twist: null }],
    };
    try {
      const exactGapPositions: number[] = Array.from(geo.mesh.positions);
      for (let i: number = 0; i < 16; ++i) {
        exactGapPositions[3 * (16 * 7 + i) + 1] = 1 - clearance;
        exactGapPositions[3 * (16 * 9 + i) + 1] = 1 + clearance;
      }
      boundary.applyShape({ positions: new Map([["tube", exactGapPositions]]) });
      assert.deepEqual(observePose(boundary, neutral), {
        regions: 2,
        vertices: 0,
      });
      assert.deepEqual(observePose(sibling, neutral), {
        regions: 0,
        vertices: 0,
      });

      const widerGapPositions: number[] = exactGapPositions.slice();
      for (let i: number = 0; i < 16; ++i)
        widerGapPositions[3 * (16 * 9 + i) + 1] = 1 + clearance + 1e-6;
      boundary.applyShape({ positions: new Map([["tube", widerGapPositions]]) });
      assert.deepEqual(observePose(boundary, neutral), {
        regions: 0,
        vertices: 0,
      });

      const bentStats: { regions: number; vertices: number } = observePose(
        boundary,
        bent,
      );
      assert.equal(bentStats.regions, 2);
      assert.ok(bentStats.vertices > 0);
      assert.deepEqual(observePose(boundary, neutral), {
        regions: 0,
        vertices: 0,
      });
    } finally {
      boundary.dispose();
      sibling.dispose();
      prepared.dispose(true);
    }
  }
});
