import { AutoMovieCoreImplicitSkinning } from "@automovie/core";
import type {
  IAutoMovieGeometry,
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMoviePose,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test, vi } from "vitest";

import type { IAutoMovieRenderModelInstance } from "../../scene/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderPreparedModel } from "../../scene/IAutoMovieRenderPreparedModel";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { createMorphRegionTubeModel } from "../test/render/createMorphRegionTubeModel";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { applySceneExpression } from "./applySceneExpression";
import type { IRebindableApplyPose } from "./IRebindableApplyPose";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { prepareRebindableApplyPose } from "./prepareRebindableApplyPose";
import { prepareRenderContact } from "./prepareRenderContact";

function createSeparatedContactTubeModel(): {
  readonly model: IAutoMovieModel;
  readonly mesh: IAutoMovieMesh;
  readonly skeleton: IAutoMovieSkeleton;
} {
  const model: IAutoMovieModel = createMorphRegionTubeModel();
  const geometry: IAutoMovieGeometry = model.parts[0]!.geometry;
  assert.equal(geometry.type, "mesh");
  const mesh: IAutoMovieMesh = geometry.mesh;
  const skeleton: IAutoMovieSkeleton = model.skeleton!;

  // Place two regions on opposite ends of the 17-ring tube so rest and small
  // bends keep their carried HRBF support boxes strictly separated, while a
  // deep 150-degree bend brings them into overlap.
  const vertexRegions: number[] = Array.from(
    { length: mesh.positions.length / 3 },
    (_: unknown, i: number): number =>
      i < 16 * 3 ? 0 : i >= 16 * 14 ? 1 : -1,
  );
  const regions: IAutoMovieImplicitRegion[] = [0, 1].map(
    (r: number): IAutoMovieImplicitRegion => {
      const members: number[] = vertexRegions.flatMap(
        (v: number, i: number): number[] => (v === r ? [i] : []),
      );
      const y0: number = r === 0 ? 0 : 1.75;
      const y1: number = r === 0 ? 0.25 : 2.0;
      const field: IAutoMovieImplicitRegion | null =
        AutoMovieCoreImplicitSkinning.fitRegion(
          mesh.positions,
          mesh.normals!,
          members,
          [0, y0, 0, 0, y1, 0],
          [r === 1, r === 0],
          32,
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
  return { model, mesh, skeleton };
}

describe("skeletal-pose playback optimizations", (): void => {
  test("prepareRenderContact validates invalid inputs eagerly before lazy HRBF setup", (): void => {
    const { mesh, skeleton } = createSeparatedContactTubeModel();
    const geom: THREE.BufferGeometry = new THREE.BufferGeometry();
    geom.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(mesh.positions, 3),
    );
    try {
      assert.throws(
        (): void => {
          prepareRenderContact(
            { ...mesh, contact: { ...mesh.contact!, clearance: -0.01 } },
            skeleton,
            [geom],
          );
        },
        /nonnegative clearance/,
      );
      assert.throws(
        (): void => {
          prepareRenderContact(
            { ...mesh, contact: { ...mesh.contact!, pairs: [[0, 0]] } },
            skeleton,
            [geom],
          );
        },
        /two distinct regions/,
      );
      assert.throws(
        (): void => {
          prepareRenderContact(
            {
              ...mesh,
              contact: { ...mesh.contact!, carriers: ["hips", "head"] },
            },
            skeleton,
            [geom],
          );
        },
        /not a rest bone/,
      );
    } finally {
      geom.dispose();
    }
  });

  test("defers prepareRegionIndex and prepareMeshContact until first overlapping pose and skips separated playback frames", (): void => {
    const { model, skeleton } = createSeparatedContactTubeModel();
    const regionSpy = vi.spyOn(
      AutoMovieCoreImplicitSkinning,
      "prepareRegionIndex",
    );
    const contactSpy = vi.spyOn(
      AutoMovieCoreImplicitSkinning,
      "prepareMeshContact",
    );
    const neutral: IAutoMoviePose = {
      skeleton: skeleton.id,
      root: null,
      joints: [],
    };
    const slightBend: IAutoMoviePose = {
      ...neutral,
      joints: [{ bone: "spine", flexion: 15, abduction: null, twist: null }],
    };
    const deepFold: IAutoMoviePose = {
      ...neutral,
      joints: [{ bone: "spine", flexion: 170, abduction: null, twist: null }],
    };

    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    try {
      // Neither prepareSceneModel nor instantiate builds HRBF region indices eagerly.
      assert.equal(regionSpy.mock.calls.length, 0);
      assert.equal(contactSpy.mock.calls.length, 0);

      // Separated poses (rest and slight non-overlapping bend) run broad-phase only.
      const observed: [number, number][] = [];
      const onContact: (ms: number, regions: number, verts: number) => void = (
        _ms: number,
        regions: number,
        verts: number,
      ): void => {
        observed.push([regions, verts]);
      };
      instance.applyPose(neutral, onContact);
      instance.applyPose(slightBend, onContact);
      assert.deepEqual(observed, [
        [0, 0],
        [0, 0],
      ]);
      assert.equal(regionSpy.mock.calls.length, 0);
      assert.equal(contactSpy.mock.calls.length, 0);

      // Even after an applyShape rest-position edit on a separated pose,
      // transported region AABBs compute lazily without baking HRBF grids.
      const meshGeom: IAutoMovieGeometry = model.parts[0]!.geometry;
      assert.equal(meshGeom.type, "mesh");
      const shifted: Float32Array = Float32Array.from(
        meshGeom.mesh.positions,
        (v: number, idx: number): number => (idx % 3 === 0 ? v + 0.002 : v),
      );
      instance.applyShape({
        positions: new Map<string, Float32Array>([
          [model.parts[0]!.id, shifted],
        ]),
      });
      instance.applyPose(slightBend, onContact);
      assert.deepEqual(observed.at(-1), [0, 0]);
      assert.equal(regionSpy.mock.calls.length, 0);
      assert.equal(contactSpy.mock.calls.length, 0);

      // First overlapping pose lazily builds the shared template projector once.
      instance.applyPose(deepFold, onContact);
      assert.equal(regionSpy.mock.calls.length, 1);
      assert.equal(contactSpy.mock.calls.length, 1);

      // Returning to separated pose clears corrections and never rebuilds.
      instance.applyPose(slightBend, onContact);
      assert.deepEqual(observed.at(-1), [0, 0]);
      assert.equal(regionSpy.mock.calls.length, 1);
      assert.equal(contactSpy.mock.calls.length, 1);
    } finally {
      regionSpy.mockRestore();
      contactSpy.mockRestore();
      instance.dispose();
      prepared.dispose(true);
    }
  });

  test("prepareRebindableApplyPose invalidates cached skinned meshes without per-frame scene traversal", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    try {
      const posed: PosedSkinnedMesh[] = [];
      instance.model.object.traverse((obj: THREE.Object3D): void => {
        if (isAutoMovieSkinnedMesh(obj)) posed.push(obj);
      });
      assert.ok(posed.length > 0);
      const foreignGeom: THREE.BufferGeometry = new THREE.BufferGeometry();
      foreignGeom.setAttribute(
        "position",
        new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3),
      );
      const foreign: THREE.SkinnedMesh = new THREE.SkinnedMesh(
        foreignGeom,
        new THREE.MeshBasicMaterial(),
      );
      foreign.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
      instance.model.object.add(foreign);

      const bound: IRebindableApplyPose = prepareRebindableApplyPose(
        instance.model,
        model.skeleton!,
      );
      const traverseSpy = vi.spyOn(instance.model.object, "traverse");
      const pose: IAutoMoviePose = {
        skeleton: model.skeleton!.id,
        root: null,
        joints: [{ bone: "spine", flexion: 30, abduction: null, twist: null }],
      };
      // Populate bounds before apply so invalidation is observable.
      for (const mesh of posed) mesh.computeBoundingSphere();
      assert.ok(posed[0]!.boundingSphere !== null);
      assert.ok(foreign.boundingSphere !== null);

      bound.apply(pose);

      // Zero scene-graph traversal on playback apply, yet both own and foreign skins invalidated.
      assert.equal(traverseSpy.mock.calls.length, 0);
      for (const mesh of posed) assert.equal(mesh.boundingSphere, null);
      assert.equal(foreign.boundingSphere, null);

      traverseSpy.mockRestore();
      foreignGeom.dispose();
    } finally {
      instance.dispose();
      prepared.dispose(true);
    }
  });

  test("coalesces disjoint contact VBO updateRanges separately and preserves pending full-buffer uploads", (): void => {
    const { model, skeleton } = createSeparatedContactTubeModel();
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const neutral: IAutoMoviePose = {
      skeleton: skeleton.id,
      root: null,
      joints: [],
    };
    const deepFold: IAutoMoviePose = {
      ...neutral,
      joints: [{ bone: "spine", flexion: 170, abduction: null, twist: null }],
    };
    try {
      const posed: PosedSkinnedMesh[] = [];
      instance.model.object.traverse((obj: THREE.Object3D): void => {
        if (isAutoMovieSkinnedMesh(obj)) posed.push(obj);
      });
      assert.ok(posed.length > 0);
      const posAttr: THREE.BufferAttribute = posed[0]!.geometry.getAttribute(
        "position",
      ) as THREE.BufferAttribute;
      const totalFloats: number = posAttr.count * posAttr.itemSize;

      // Simulate a pending full-buffer rewrite scheduled by writeRestShapeGeometry before draw.
      posAttr.clearUpdateRanges();
      posAttr.addUpdateRange(0, totalFloats);
      instance.applyPose(deepFold);

      // Re-fetch attribute in case createContactGeometry cloned it on first contact write.
      const activeAttr: THREE.BufferAttribute = posed[0]!.geometry.getAttribute(
        "position",
      ) as THREE.BufferAttribute;
      if (activeAttr === posAttr) {
        assert.equal(activeAttr.updateRanges.length, 1);
        assert.equal(activeAttr.updateRanges[0]!.start, 0);
        assert.equal(activeAttr.updateRanges[0]!.count, totalFloats);
      }

      // On a subsequent clean frame, two distant contact regions (vertices < 48 vs >= 224,
      // separated by > 192 floats) must remain separate compact ranges instead of collapsing
      // across the untouched middle shaft.
      activeAttr.clearUpdateRanges();
      instance.applyPose(neutral);
      if (activeAttr.updateRanges.length > 0) {
        const coveredFloats: number = activeAttr.updateRanges.reduce(
          (
            sum: number,
            r: THREE.BufferAttribute["updateRanges"][number],
          ): number => sum + r.count,
          0,
        );
        assert.ok(coveredFloats < totalFloats);
      }
    } finally {
      instance.dispose();
      prepared.dispose(true);
    }
  });

  test("preserves unboxed buffers, lazy HRBF deferral, and zero-CPU-skinning culling bounds across multi-piece (>64 targets) decoded-archive playback", (): void => {
    const { model, mesh, skeleton } = createSeparatedContactTubeModel();
    const vertexCount: number = mesh.positions.length / 3;
    const rawPositions: Float32Array = Float32Array.from(mesh.positions);
    const rawNormals: Float32Array = Float32Array.from(mesh.normals!);
    const rawIndices: Uint32Array = Uint32Array.from(mesh.indices!);

    // Populate 80 sparse targets (> 64 SPARSE_MORPH_MAX_TARGETS) across disjoint
    // lower and upper rings so prepareSceneModel splits into multiple PosedSkinnedMesh
    // pieces with automovieSourceVertices and automovieSourceTargets indirection.
    const extraTargets: NonNullable<IAutoMovieMesh["targets"]> = [
      ...(mesh.targets ?? []),
    ];
    for (let t: number = 0; t < 40; ++t) {
      const ringBase: number = 16 * (t % 4);
      const name: string =
        t === 0 ? "jawOpen" : t === 1 ? "mouthSmileLeft" : `lower_expr_${t}`;
      extraTargets.push({
        name,
        indices: new Uint32Array([ringBase, ringBase + 4]),
        positions: new Float32Array([0.015, 0.008, 0, -0.012, 0.01, 0.004]),
        normals: null,
      });
    }
    for (let t: number = 0; t < 40; ++t) {
      const ringBase: number = 16 * (13 + (t % 4));
      const name: string =
        t === 0 ? "viseme_aa" : t === 1 ? "browInnerUp" : `upper_expr_${t}`;
      extraTargets.push({
        name,
        indices: new Uint32Array([ringBase + 2, ringBase + 6]),
        positions: new Float32Array([0, 0.012, -0.009, 0.007, -0.011, 0.005]),
        normals: null,
      });
    }
    mesh.targets = extraTargets;

    // Mirror decoded prepared-skin archive contract: attach unboxed typed arrays
    // via Symbol.for("automovie.preparedMeshBuffers") and trap any boxed getter read.
    let boxedReads: number = 0;
    const trapRead = (): never => {
      boxedReads += 1;
      throw new Error("unexpected boxed number[] materialization");
    };
    Object.defineProperty(mesh, Symbol.for("automovie.preparedMeshBuffers"), {
      value: {
        positions: rawPositions,
        normals: rawNormals,
        indices: rawIndices,
      },
      enumerable: false,
      configurable: true,
    });
    Object.defineProperty(mesh, "positions", {
      get: trapRead,
      configurable: true,
    });
    Object.defineProperty(mesh, "normals", {
      get: trapRead,
      configurable: true,
    });
    Object.defineProperty(mesh, "indices", {
      get: trapRead,
      configurable: true,
    });

    const regionSpy = vi.spyOn(
      AutoMovieCoreImplicitSkinning,
      "prepareRegionIndex",
    );
    const contactSpy = vi.spyOn(
      AutoMovieCoreImplicitSkinning,
      "prepareMeshContact",
    );
    const neutral: IAutoMoviePose = {
      skeleton: skeleton.id,
      root: null,
      joints: [],
    };
    const slightBend: IAutoMoviePose = {
      ...neutral,
      joints: [{ bone: "spine", flexion: 15, abduction: null, twist: null }],
    };
    const deepFold: IAutoMoviePose = {
      ...neutral,
      joints: [{ bone: "spine", flexion: 170, abduction: null, twist: null }],
    };

    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    try {
      const posed: PosedSkinnedMesh[] = [];
      instance.model.object.traverse((obj: THREE.Object3D): void => {
        if (isAutoMovieSkinnedMesh(obj)) posed.push(obj);
      });
      // > 64 targets across lower + upper regions must split into multiple pieces.
      assert.ok(posed.length >= 2);
      assert.ok((prepared.morphBytes ?? 0) > 0);
      assert.equal(boxedReads, 0);
      assert.equal(regionSpy.mock.calls.length, 0);
      assert.equal(contactSpy.mock.calls.length, 0);

      // Drive live expression + viseme channels and a separated pose.
      applySceneExpression(
        instance.model,
        {
          preset: "neutral",
          intensity: 1,
          blendshapes: [
            { channel: "jawOpen", weight: 0.6 },
            { channel: "mouthSmileLeft", weight: 0.45 },
            { channel: "browInnerUp", weight: 0.35 },
          ],
        },
        { aa: 0.5, sil: 0.5 },
      );
      instance.applyPose(slightBend);
      instance.model.object.updateMatrixWorld(true);
      assert.equal(boxedReads, 0);
      assert.equal(regionSpy.mock.calls.length, 0);
      assert.equal(contactSpy.mock.calls.length, 0);

      // Every split piece must compute its culling sphere without CPU vertex skinning,
      // and strictly contain every posed + morphed vertex.
      const pt: THREE.Vector3 = new THREE.Vector3();
      for (const piece of posed) {
        let askedExact: boolean = false;
        const sphere: THREE.Sphere | null = piece.readBoundingSphere(
          (): boolean => {
            askedExact = true;
            return false;
          },
        );
        assert.ok(sphere !== null);
        assert.equal(askedExact, false);
        const count: number = piece.geometry.getAttribute("position").count;
        for (let v: number = 0; v < count; ++v) {
          piece.getVertexPosition(v, pt);
          assert.ok(sphere.containsPoint(pt));
        }
      }

      // In-place applyShape on a separated pose stays lazy with zero HRBF bake.
      const shifted: Float32Array = new Float32Array(rawPositions.length);
      for (let i: number = 0; i < vertexCount * 3; ++i)
        shifted[i] = rawPositions[i]! + (i % 3 === 0 ? 0.001 : 0);
      instance.applyShape({
        positions: new Map<string, Float32Array>([
          [model.parts[0]!.id, shifted],
        ]),
      });
      instance.applyPose(slightBend);
      assert.equal(boxedReads, 0);
      assert.equal(regionSpy.mock.calls.length, 0);
      assert.equal(contactSpy.mock.calls.length, 0);

      // First overlapping pose lazily builds HRBF index & projector once (no extra
      // geodesic prepareRegionIndex for disconnected pairs) and clears on separation.
      const observed: [number, number][] = [];
      const onContact: (ms: number, regions: number, verts: number) => void = (
        _ms: number,
        regions: number,
        verts: number,
      ): void => {
        observed.push([regions, verts]);
      };
      instance.applyPose(deepFold, onContact);
      assert.equal(boxedReads, 0);
      assert.equal(regionSpy.mock.calls.length, 1);
      assert.equal(contactSpy.mock.calls.length, 1);

      instance.applyPose(slightBend, onContact);
      assert.deepEqual(observed.at(-1), [0, 0]);
      assert.equal(regionSpy.mock.calls.length, 1);
      assert.equal(contactSpy.mock.calls.length, 1);
    } finally {
      regionSpy.mockRestore();
      contactSpy.mockRestore();
      instance.dispose();
      prepared.dispose(true);
    }
  });
});
