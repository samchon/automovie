import {
  AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type {
  IAutoMovieGeometry,
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
  IAutoMovieResolvedBone,
  IAutoMovieRigPose,
  IAutoMovieSkinSurface,
  IAutoMovieSkinTrack,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { AutoMovieRenderPreparedModel } from "../../scene/mesh/AutoMovieRenderPreparedModel";
import { listDrawFaults } from "../draw-faults/listDrawFaults";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { buildSceneModel } from "../scene-assembly/buildSceneModel";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { createModel } from "../test/engine/createModel";
import { bendTube } from "../test/render/bendTube";
import { createMorphRegionTubeModel } from "../test/render/createMorphRegionTubeModel";
import { createTubeRig } from "../test/render/createTubeRig";
import { foldStagedTube } from "../test/render/foldStagedTube";
import { resolveRigBones } from "../test/render/resolveRigBones";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { applyTargetWeights } from "./applyTargetWeights";
import type { IRebindableApplyPose } from "./IRebindableApplyPose";
import { listSkinCopies } from "./listSkinCopies";
import { prepareModelSkinDrawing } from "./prepareModelSkinDrawing";
import { prepareRebindableApplyPose } from "./prepareRebindableApplyPose";

test("a template reconstructs a driven skin even without contact regions", (): void => {
  const model: IAutoMovieModel = createMorphRegionTubeModel();
  const geometry: IAutoMovieGeometry = model.parts[0]!.geometry;
  assert.equal(geometry.type, "mesh");
  geometry.mesh.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };
  const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
  const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
  const neutral: IAutoMovieRigPose = bendTube();
  const moved: number[] = [];
  function observe(_ms: number, regions: number, vertices: number): void {
    assert.equal(regions, 0);
    moved.push(vertices);
  }
  try {
    instance.applyPose(bendTube(150), observe);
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
          // Each field ends 5 cm before the hinge, so the two are apart at rest.
          0.05,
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
  const neutral: IAutoMovieRigPose = bendTube();
  const bent: IAutoMovieRigPose = bendTube(150);
  const rest: readonly IAutoMovieResolvedBone[] = resolveRigBones(model.rig!);
  const posed: readonly IAutoMovieResolvedBone[] = resolveRigBones(model.rig!, bent);
  // The fold is past the end of both driven targets, and the face sets the others.
  const weights: number[] = [1, 1, 0.5, 1];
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
  const { apply }: IRebindableApplyPose = prepareRebindableApplyPose(direct, model.rig!);
  const face: ReadonlyMap<string, number> = new Map([["mouthSmileLeft", 0.5], ["viseme_aa", 1]]);
  try {
    applyTargetWeights(first.model.object, face);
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
    applyTargetWeights(direct.object, face);
    apply(bent);
    compare(direct, expected);
    applyTargetWeights(other.model.object, face);
    other.applyPose(bent);
    applyTargetWeights(first.model.object, new Map());
    first.applyPose(neutral);
    compare(first.model, mesh.positions);
    first.dispose();
    compare(other.model, expected);
    applyTargetWeights(other.model.object, new Map());
    other.applyPose(neutral);
    compare(other.model, mesh.positions);
    applyTargetWeights(direct.object, new Map());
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

test("refreshes contact projector on morphDeltas, bone-local rigid transport and radial scaling (#5154)", (): void => {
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
    model.rig = createTubeRig({ x: 0, y: spineY, z: 0 });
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
            // Each field ends 5 cm short of the joined end of its segment.
            0.05,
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

  const neutral: IAutoMovieRigPose = bendTube();
  const bent: IAutoMovieRigPose = bendTube(150);
  const face: ReadonlyMap<string, number> = new Map([["mouthSmileLeft", 0.5], ["viseme_aa", 1]]);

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

    applyTargetWeights(liveMorph.model.object, face);
    applyTargetWeights(morphRef.model.object, face);
    liveMorph.applyPose(bent);
    morphRef.applyPose(bent);
    compareInstances(liveMorph, morphRef, 1e-6, "contact-morph-deltas");

    // 2. Bone-local rigid transport of spine + region 1.
    const rigidGeo: IAutoMovieGeometry = rigidRefModel.parts[0]!.geometry;
    assert.equal(rigidGeo.type, "mesh");
    liveRigid.applyShape({
      positions: new Map([["tube", rigidGeo.mesh.positions]]),
      normals: new Map([["tube", rigidGeo.mesh.normals!]]),
      rig: rigidRefModel.rig!,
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

    // 3. Bone-local radial widening + lift. The neutral pose skips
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

test("keeps a resting skin as it is, and solves it for a morph, strain, a moved skin joint and a field-only obstacle", (): void => {
  function buildTubeWithContact(options?: {
    expressionShiftY?: number;
    restDrivenShiftY?: number;
    strain?: boolean;
    tip?: boolean;
    fieldOnlySecondRegion?: boolean;
    clearance?: number;
  }): IAutoMovieModel {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const geometry: IAutoMovieGeometry = model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    if (options?.strain)
      mesh.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };
    if (options?.tip) {
      // Give the end ring to a third joint, which carries neither contact field.
      mesh.skin!.joints.push("tip");
      for (let vertex: number = 16 * 16; vertex < mesh.positions.length / 3; ++vertex)
        mesh.skin!.boneIndices[4 * vertex + 1] = 2;
      const { links, joints = [], ...rig } = model.rig!.rig;
      model.rig = {
        ...model.rig!,
        rig: {
          ...rig,
          links: [...links, { id: "tip", mass: null, solids: [] }],
          joints: [
            ...joints,
            { ...joints[0]!, id: "tip", parent: "spine", child: "tip" },
          ],
        },
      };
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
        weight: {
          factors: [
            {
              coordinate: { of: "spine", axis: "flexion" },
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
            // Each field ends 5 cm before the hinge, so the two are apart at rest.
            0.05,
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
    pose: IAutoMovieRigPose,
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

  // 1. Expression deformation at rest must not be skipped, and clearing the
  //    expression restores prior corrections and reports 0/0.
  {
    const model: IAutoMovieModel = buildTubeWithContact({
      expressionShiftY: 0.3,
    });
    const geo: IAutoMovieGeometry = model.parts[0]!.geometry;
    assert.equal(geo.type, "mesh");
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const neutral: IAutoMovieRigPose = bendTube();
    try {
      assert.deepEqual(observePose(instance, neutral), {
        regions: 0,
        vertices: 0,
      });
      applyTargetWeights(instance.model.object, new Map([["mouthSmileLeft", 1]]));
      const expressed: { regions: number; vertices: number } = observePose(
        instance,
        neutral,
      );
      assert.equal(expressed.regions, 2);
      assert.ok(expressed.vertices > 0);
      applyTargetWeights(instance.model.object, new Map());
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
        observePose(instance, bendTube()).regions,
        2,
      );
    } finally {
      instance.dispose();
      prepared.dispose(true);
    }
  }

  // 3. Strain has no work at rest. Bending still asks both contact regions.
  {
    const model: IAutoMovieModel = buildTubeWithContact({ strain: true });
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    try {
      assert.deepEqual(
        observePose(instance, bendTube()),
        { regions: 0, vertices: 0 },
      );
      assert.equal(observePose(instance, bendTube(150)).regions, 2);
      assert.deepEqual(observePose(instance, bendTube()), { regions: 0, vertices: 0 });
    } finally {
      instance.dispose();
      prepared.dispose(true);
    }
  }

  // 4. A pose that moves a link of no carrier must not skip.
  {
    const model: IAutoMovieModel = buildTubeWithContact({ tip: true });
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    try {
      const neutral: IAutoMovieRigPose = bendTube();
      assert.deepEqual(observePose(instance, neutral), {
        regions: 0,
        vertices: 0,
      });
      assert.equal(
        observePose(instance, {
          root: null,
          values: [{ coordinate: { of: "tip", axis: "flexion" }, value: 20 }],
        }).regions,
        2,
      );
    } finally {
      instance.dispose();
      prepared.dispose(true);
    }
  }

  // 5. A field-only obstacle (0 member vertices on region 1) is one once a link has moved.
  {
    const model: IAutoMovieModel = buildTubeWithContact({
      fieldOnlySecondRegion: true,
    });
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    try {
      assert.equal(observePose(instance, bendTube()).regions, 0);
      assert.equal(observePose(instance, bendTube(150)).regions, 2);
    } finally {
      instance.dispose();
      prepared.dispose(true);
    }
  }

  // 6. A gap of exactly 2 * clearance touches at rest, and a wider one does not. The
  //    contact holds what touches at rest, so neither moves there.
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
    const neutral: IAutoMovieRigPose = bendTube();
    const bent: IAutoMovieRigPose = bendTube(150);
    try {
      const exactGapPositions: number[] = Array.from(geo.mesh.positions);
      for (let i: number = 0; i < 16; ++i) {
        exactGapPositions[3 * (16 * 7 + i) + 1] = 1 - clearance;
        exactGapPositions[3 * (16 * 9 + i) + 1] = 1 + clearance;
      }
      boundary.applyShape({ positions: new Map([["tube", exactGapPositions]]) });
      assert.deepEqual(observePose(boundary, neutral), {
        regions: 0,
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

test("reports both contributing skin keys and clears a replaced or zero-weight miss", () => {
  const { model, staged, motion } = foldStagedTube();
  const prepared = AutoMovieRenderPreparedModel.prepare(model);
  const surface: IAutoMovieSkinSurface = {
    corrected: new Int16Array(0), unit: 0, shading: new Int16Array(0),
    vertices: new Int32Array(0), shifts: new Float64Array(0),
    shaded: new Int32Array(0), turns: new Float32Array(0),
  };
  const clear = { load: 0, stretched: false, leaned: false, flat: 0 };
  const shift = { ...surface, missed: { ...clear, short: 0.002 } };
  const normal = { ...surface, missed: { ...clear, dulled: 0.125 } };
  try {
    const player = prepared.instantiate().bindBody(staged).prepare(motion);
    const take = (first: IAutoMovieSkinSurface, last: IAutoMovieSkinSurface) =>
      player.take([{
        part: "tube", reach: new Int32Array(0),
        keys: [{ second: 0, surface: first }, { second: 2, surface: last }],
      }], motion.interval);
    const messages = (second: number, side: "left" | "right" = "right"): string[] => {
      player.write(motion.read(second, side), second, side);
      const found: string[] = [];
      player.object.traverse((piece) => {
        for (const fault of readDrawFaults(piece))
          if (fault.code === "skin-unmet")
            found.push(...(fault.message.match(/2 mm short|0\.125 short/gu) ?? [fault.message]));
      });
      return found;
    };
    take(shift, normal);
    assert.deepEqual(messages(0), ["2 mm short"]);
    // The second share underflows to zero when divided by the two-second span.
    assert.deepEqual(messages(Number.MIN_VALUE), ["2 mm short"]);
    assert.deepEqual(messages(2), ["0.125 short"]);
    assert.deepEqual(messages(1), ["2 mm short", "0.125 short"]);
    const diagnostics = () => listDrawFaults(player.object);
    const pair = diagnostics();
    const rows = pair.findings.filter(({ code }) => code === "skin-unmet");
    assert.equal(rows.length, 1);
    assert.match(rows[0]!.message, /2 mm short.*0\.125 short/u);
    assert.equal(pair.coverage.filter(({ key }) => key === rows[0]!.key).length, 1);
    assert.deepEqual(messages(1.75), ["2 mm short", "0.125 short"]);
    assert.deepEqual(messages(0.25), ["2 mm short", "0.125 short"]);
    take(normal, shift);
    assert.deepEqual(messages(1), ["0.125 short", "2 mm short"]);
    const reversed = diagnostics().findings.filter(({ code }) => code === "skin-unmet");
    assert.deepEqual(reversed.map(({ key }) => key), [rows[0]!.key]);
    assert.match(reversed[0]!.message, /0\.125 short.*2 mm short/u);
    take(surface, surface);
    assert.deepEqual(messages(1), []);
    assert.equal(diagnostics().coverage.some(({ key }) => key === rows[0]!.key), false);
    take(shift, normal);
    assert.deepEqual(messages(1), ["2 mm short", "0.125 short"]);
    assert.deepEqual(diagnostics(), pair);
    player.take([{ part: "tube", reach: new Int32Array(0), keys: [{ second: 1, surface: normal }] }],
      { start: 1, end: 1 }, "left");
    assert.deepEqual(messages(1, "left"), ["0.125 short"]);
    assert.deepEqual(messages(1, "right"), ["2 mm short", "0.125 short"]);
    assert.deepEqual(messages(1, "left"), ["0.125 short"]);
  } finally {
    prepared.dispose(true);
  }
});

test("a held track leaves every copy alone and a changing one queues only the affected spans", (): void => {
  const positions = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  const pieces = [[0, 1, 1], [1, 2]].map((sources) => {
    const geometry = new THREE.BufferGeometry();
    geometry.userData.automovieSourceVertices = Int32Array.from(sources);
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(
      sources.flatMap((i) => positions.slice(i * 3, i * 3 + 3)), 3,
    ));
    return { geometry, mesh: new THREE.Mesh(geometry) };
  });
  const copies = listSkinCopies(3, pieces.map(({ geometry }) => geometry));
  const drawing = prepareModelSkinDrawing(createModel(null), new Map([["part-1", {
    mesh: { positions, normals: null, uvs: null, indices: null, skin: null },
    pieces, copies: () => copies,
  }]]), () => assert.fail("a solved track needs no solver"));
  const fold: IAutoMovieSkinSurface = {
    corrected: Int16Array.of(2, 0, 0), unit: 1, shading: Int16Array.of(16_383, 0, 0),
    vertices: new Int32Array(0), shifts: new Float64Array(0),
    shaded: new Int32Array(0), turns: new Float32Array(0),
  };
  const lift: IAutoMovieSkinSurface = {
    ...fold, unit: 0,
    vertices: Int32Array.of(2), shifts: Float64Array.of(0, 1, 0),
    shaded: Int32Array.of(2), turns: Float32Array.of(0, 0, 1),
  };
  const tracks: readonly IAutoMovieSkinTrack[] = [{
    part: "part-1", reach: Int32Array.of(1),
    keys: [{ second: 0, surface: fold }, { second: 1, surface: lift }],
  }];
  function queued(): number {
    let bytes: number = 0;
    for (const { geometry } of pieces)
      for (const name of ["position", "skinTurn"]) {
        const attribute = geometry.getAttribute(name) as THREE.BufferAttribute;
        for (const { count } of attribute.updateRanges)
          bytes += count * attribute.array.BYTES_PER_ELEMENT;
        attribute.onUploadCallback();
        attribute.clearUpdateRanges();
      }
    return bytes;
  }
  // Each copy queues two triples of floats. Three copies of vertex 1
  // fold, and vertex 2 alone lifts. These are ranges, not driver traffic.
  drawing.play(tracks, 0, "right");
  assert.equal(queued(), 72);
  for (let frame: number = 1; frame <= 60; ++frame) drawing.play(tracks, -frame / 60, "left");
  assert.equal(queued(), 0);
  const second = pieces[1]!.geometry;
  assert.equal(second.getAttribute("position").getX(0), 3);
  let changing: number = 0;
  for (let frame: number = 1; frame <= 60; ++frame) {
    drawing.play(tracks, frame / 64, "right");
    changing += queued();
  }
  assert.equal(changing, 60 * 96);
  // The last instant is 15/16, exactly representable by the attributes.
  assert.equal(second.getAttribute("position").getX(0), 1.125);
  assert.equal(second.getAttribute("position").getY(1), 1.9375);
  assert.equal(second.getAttribute("skinTurn").getZ(1), 0.9375);
  drawing.play(tracks, 2, "right");
  assert.equal(queued(), 96);
  drawing.play(tracks, 1, "left");
  assert.equal(queued(), 0);
  drawing.play([], 0, "right");
  assert.equal(queued(), 24);
  assert.equal(second.getAttribute("position").getY(1), 1);
  assert.equal(second.getAttribute("skinTurn").getZ(1), 0);
  drawing.play(tracks, 0, "right");
  assert.equal(queued(), 72);
  assert.equal(second.getAttribute("position").getX(0), 3);
});
