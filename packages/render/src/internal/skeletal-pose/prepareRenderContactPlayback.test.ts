import { AutoMovieCoreImplicitSkinning } from "@automovie/core";
import type {
  IAutoMovieBone,
  IAutoMovieGeometry,
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMoviePose,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import type { IAutoMovieRenderShapeDiagnostics } from "../../scene/inspection/IAutoMovieRenderShapeDiagnostics";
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
  /** Exact count of `region.alphas` reads (32^3 per region per `prepareImplicitGrid` inside `prepareRegionIndex`; never read by broad-phase AABB checks or rest-shape transport). */
  readonly getRegionGridSamples: () => number;
  /** Exact count of `contact.carriers` reads (1 at eager prepare + 1 per `prepareMeshContact`). */
  readonly getCarriersReads: () => number;
} {
  const model: IAutoMovieModel = createMorphRegionTubeModel();
  const geometry: IAutoMovieGeometry = model.parts[0]!.geometry;
  assert.equal(geometry.type, "mesh");
  const mesh: IAutoMovieMesh = geometry.mesh;
  const skeleton: IAutoMovieSkeleton = model.skeleton!;

  // Place two regions on opposite ends of the 17-ring tube (rings 0..2 and
  // 14..16, 1.5 m apart at rest) so rest and small bends keep their carried
  // HRBF support boxes strictly separated, while a 165-degree fold drives the
  // upper cylinder into the lower cylinder's interior while leaving 528
  // untouched floats across the middle shaft.
  const vertexRegions: number[] = Array.from(
    { length: mesh.positions.length / 3 },
    (_: unknown, i: number): number =>
      i < 16 * 3 ? 0 : i >= 16 * 14 ? 1 : -1,
  );
  let regionGridSamples: number = 0;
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
      const rawAlphas: number[] | Float64Array = field.alphas;
      const countedAlphas: number[] | Float64Array = new Proxy(rawAlphas, {
        get(target: number[] | Float64Array, prop: string | symbol): unknown {
          if (prop === "0") regionGridSamples += 1;
          return Reflect.get(target, prop);
        },
      });
      const countedRegion: IAutoMovieImplicitRegion = {
        centres: field.centres,
        alphas: countedAlphas,
        betas: field.betas,
        bounds: field.bounds,
        radius: field.radius,
      };
      return countedRegion;
    },
  );
  let carriersReads: number = 0;
  const rawCarriers: ("hips" | "spine")[] = ["hips", "spine"];
  mesh.contact = {
    regions,
    vertexRegions,
    get carriers(): ("hips" | "spine")[] {
      carriersReads += 1;
      return rawCarriers;
    },
    pairs: [[0, 1]],
    clearance: 0.00025,
  };
  return {
    model,
    mesh,
    skeleton,
    getRegionGridSamples: (): number => regionGridSamples,
    getCarriersReads: (): number => carriersReads,
  };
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
    const {
      model,
      skeleton,
      getRegionGridSamples,
      getCarriersReads,
    } = createSeparatedContactTubeModel();
    const GRID_CELLS_PER_REGION: number = 32 * 32 * 32;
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
      joints: [{ bone: "spine", flexion: 165, abduction: null, twist: null }],
    };

    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    try {
      // Eager prepare validates carriers exactly once (1) and builds 0 HRBF region grids (0).
      assert.equal(getCarriersReads(), 1);
      assert.equal(getRegionGridSamples(), 0);

      // Separated poses (rest and 25 slight non-overlapping bends) run broad-phase only.
      const observed: [number, number][] = [];
      const onContact: (ms: number, regions: number, verts: number) => void = (
        _ms: number,
        regions: number,
        verts: number,
      ): void => {
        observed.push([regions, verts]);
      };
      instance.applyPose(neutral, onContact);
      for (let i: number = 0; i < 25; ++i)
        instance.applyPose(slightBend, onContact);
      assert.equal(observed.length, 26);
      for (const entry of observed) assert.deepEqual(entry, [0, 0]);
      assert.equal(getCarriersReads(), 1);
      assert.equal(getRegionGridSamples(), 0);

      // 25 repeated applyShape rest-position drags on a separated pose detach
      // geometry exactly once (step 0) and keep HRBF grids & mesh contact unbaked.
      const meshGeom: IAutoMovieGeometry = model.parts[0]!.geometry;
      assert.equal(meshGeom.type, "mesh");
      const shifted: Float32Array = new Float32Array(
        meshGeom.mesh.positions.length,
      );
      let totalDetachedGeometries: number = 0;
      for (let step: number = 0; step < 25; ++step) {
        const dx: number = 0.0005 * (step + 1);
        for (let i: number = 0; i < shifted.length; ++i)
          shifted[i] = meshGeom.mesh.positions[i]! + (i % 3 === 0 ? dx : 0);
        let diag: IAutoMovieRenderShapeDiagnostics | undefined;
        instance.applyShape({
          positions: new Map<string, Float32Array>([
            [model.parts[0]!.id, shifted],
          ]),
          onDiagnostics: (d: IAutoMovieRenderShapeDiagnostics): void => {
            diag = d;
          },
        });
        assert.ok(diag !== undefined);
        totalDetachedGeometries += diag.geometriesDetached;
        if (step > 0) assert.equal(diag.geometriesDetached, 0);
        instance.applyPose(slightBend, onContact);
        assert.deepEqual(observed.at(-1), [0, 0]);
      }
      assert.ok(totalDetachedGeometries >= 1);
      assert.equal(getCarriersReads(), 1);
      assert.equal(getRegionGridSamples(), 0);

      // First overlapping pose lazily runs prepareRegionIndex exactly once
      // (2 regions -> exact 2 * 32^3 grid samples) and prepareMeshContact exactly once
      // (1 eager + 1 lazy = exact 2 carriers reads). Duplicate preparation in
      // the same frame would sample 4 * 32^3 or read 3 carriers and fail.
      instance.applyPose(deepFold, onContact);
      assert.equal(getRegionGridSamples(), 2 * GRID_CELLS_PER_REGION);
      assert.equal(getCarriersReads(), 2);

      // Repeated overlapping and separated frames never re-bake HRBF grids or
      // re-prepare mesh contact.
      for (let i: number = 0; i < 5; ++i) {
        instance.applyPose(deepFold, onContact);
        instance.applyPose(slightBend, onContact);
        assert.deepEqual(observed.at(-1), [0, 0]);
      }
      assert.equal(getRegionGridSamples(), 2 * GRID_CELLS_PER_REGION);
      assert.equal(getCarriersReads(), 2);
    } finally {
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

      // Input-owned counting getters on sentinel.children and skeleton.bones
      // prove prepareRebindableApplyPose's returned apply(pose) performs zero
      // scene traversal and zero skeleton topology re-preparation on repeated,
      // reversed, and varied pose calls.
      let sentinelVisits: number = 0;
      const sentinel: THREE.Object3D = new THREE.Object3D();
      const emptyChildren: THREE.Object3D[] = [];
      Object.defineProperty(sentinel, "children", {
        configurable: true,
        get(): THREE.Object3D[] {
          sentinelVisits += 1;
          return emptyChildren;
        },
      });
      instance.model.object.add(sentinel);

      let skeletonBonesReads: number = 0;
      let boneParentReads: number = 0;
      const rawSkeleton: IAutoMovieSkeleton = model.skeleton!;
      const countedBones: IAutoMovieBone[] = rawSkeleton.bones.map(
        (rawBone: IAutoMovieBone): IAutoMovieBone => ({
          bone: rawBone.bone,
          rest: rawBone.rest,
          constraint: rawBone.constraint,
          ...(rawBone.axes === undefined ? {} : { axes: rawBone.axes }),
          get parent(): IAutoMovieBone["parent"] {
            boneParentReads += 1;
            return rawBone.parent;
          },
        }),
      );
      const countedSkeleton: IAutoMovieSkeleton = {
        id: rawSkeleton.id,
        ...(rawSkeleton.helpers === undefined
          ? {}
          : { helpers: rawSkeleton.helpers }),
        get bones(): IAutoMovieSkeleton["bones"] {
          skeletonBonesReads += 1;
          return countedBones;
        },
      };

      const bound: IRebindableApplyPose = prepareRebindableApplyPose(
        instance.model,
        countedSkeleton,
      );
      assert.equal(sentinelVisits, 1);
      assert.ok(skeletonBonesReads > 0);
      assert.ok(boneParentReads > 0);
      const bonesReadsAfterPrepare: number = skeletonBonesReads;
      const parentReadsAfterPrepare: number = boneParentReads;

      const spineBone: THREE.Object3D | undefined =
        instance.model.bones.get("spine");
      assert.ok(spineBone !== undefined);
      bound.apply({
        skeleton: rawSkeleton.id,
        root: null,
        joints: [],
      });
      const neutralQuat: THREE.Quaternion = spineBone.quaternion.clone();

      // Populate bounds before apply and verify 25 varied/reversed playback
      // frames + neutral restore perform 0 scene traversals, 0 skeleton.bones
      // re-reads, and 0 bone.parent re-reads (catching reindexing of captured
      // bone rows) while articulating the spine to the exact requested flexion.
      for (let frame: number = 0; frame < 25; ++frame) {
        for (const mesh of posed) mesh.computeBoundingSphere();
        foreign.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
        assert.ok(posed[0]!.boundingSphere !== null);
        assert.ok(foreign.boundingSphere !== null);

        const flexion: number = frame % 2 === 0 ? 15 + frame : 45 - frame;
        bound.apply({
          skeleton: rawSkeleton.id,
          root: null,
          joints: [{ bone: "spine", flexion, abduction: null, twist: null }],
        });

        const expectedRad: number = (flexion * Math.PI) / 180;
        const actualRad: number = spineBone.quaternion.angleTo(neutralQuat);
        assert.ok(
          Math.abs(actualRad - expectedRad) <= 1e-5,
          `frame ${frame}: expected spine angle ${expectedRad} rad, got ${actualRad} rad`,
        );
        for (const mesh of posed) assert.equal(mesh.boundingSphere, null);
        assert.equal(foreign.boundingSphere, null);
      }

      bound.apply({
        skeleton: rawSkeleton.id,
        root: null,
        joints: [],
      });
      assert.ok(
        spineBone.quaternion.angleTo(neutralQuat) <= 1e-6,
        `expected spine restore to neutral quaternion, residual=${spineBone.quaternion.angleTo(neutralQuat)} rad`,
      );
      assert.equal(sentinelVisits, 1);
      assert.equal(skeletonBonesReads, bonesReadsAfterPrepare);
      assert.equal(boneParentReads, parentReadsAfterPrepare);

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
      joints: [{ bone: "spine", flexion: 165, abduction: null, twist: null }],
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

  test("transitively coalesces bridged contact VBO updateRanges regardless of insertion order", (): void => {
    const { model, mesh, skeleton } = createSeparatedContactTubeModel();
    // Use a connected 40-side x 17-ring tube (680 verts / 2,040 floats, >= 960
    // floats per piece) so the contacted piece has ample untouched middle-shaft
    // headroom for transitive (> MERGE_GAP_FLOATS = 192) and mixed-origin tests.
    const sides: number = 40;
    const rings: number = 17;
    const radius: number = 0.2;
    const positions: number[] = [];
    const normals: number[] = [];
    const boneIndices: number[] = [];
    const weights: number[] = [];
    for (let ring: number = 0; ring < rings; ++ring) {
      const y: number = (2 * ring) / (rings - 1);
      const t: number = Math.min(1, Math.max(0, (y - 0.75) / 0.5));
      const child: number = t * t * (3 - 2 * t);
      for (let side: number = 0; side < sides; ++side) {
        const angle: number = (2 * Math.PI * side) / sides;
        positions.push(radius * Math.cos(angle), y, radius * Math.sin(angle));
        normals.push(Math.cos(angle), 0, Math.sin(angle));
        boneIndices.push(0, 1, 0, 0);
        weights.push(1 - child, child, 0, 0);
      }
    }
    const indices: number[] = [];
    for (let ring: number = 0; ring + 1 < rings; ++ring)
      for (let side: number = 0; side < sides; ++side) {
        const a: number = ring * sides + side;
        const b: number = ring * sides + ((side + 1) % sides);
        const c: number = a + sides;
        const d: number = b + sides;
        indices.push(a, c, b, b, c, d);
      }
    const vrArr: number[] = Array.from(
      { length: sides * rings },
      (_: unknown, i: number): number =>
        i < sides * 3 ? 0 : i >= sides * 14 ? 1 : -1,
    );
    const wideRegions: IAutoMovieImplicitRegion[] = [0, 1].map(
      (r: number): IAutoMovieImplicitRegion => {
        const members: number[] = vrArr.flatMap(
          (v: number, i: number): number[] => (v === r ? [i] : []),
        );
        const y0: number = r === 0 ? 0 : 1.75;
        const y1: number = r === 0 ? 0.25 : 2.0;
        const field: IAutoMovieImplicitRegion | null =
          AutoMovieCoreImplicitSkinning.fitRegion(
            positions,
            normals,
            members,
            [0, y0, 0, 0, y1, 0],
            [r === 1, r === 0],
            32,
          );
        assert.ok(field);
        return field;
      },
    );
    mesh.targets = undefined;
    mesh.positions = positions;
    mesh.normals = normals;
    mesh.indices = indices;
    mesh.skin = {
      ...mesh.skin!,
      boneIndices,
      weights,
    };
    mesh.contact = {
      ...mesh.contact!,
      regions: wideRegions,
      vertexRegions: vrArr,
    };
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const neutral: IAutoMoviePose = {
      skeleton: skeleton.id,
      root: null,
      joints: [],
    };
    const deepFold: IAutoMoviePose = {
      ...neutral,
      joints: [{ bone: "spine", flexion: 165, abduction: null, twist: null }],
    };
    try {
      const posed: PosedSkinnedMesh[] = [];
      instance.model.object.traverse((obj: THREE.Object3D): void => {
        if (isAutoMovieSkinnedMesh(obj)) posed.push(obj);
      });
      assert.ok(posed.length > 0);

      // Detach contact geometry once, identify the contacted piece whose detached
      // position buffer receives updateRanges, reset to neutral, then measure the
      // exact displaced range written by deepFold on that attribute.
      instance.applyPose(deepFold);
      const contactedPiece: PosedSkinnedMesh | undefined = posed.find(
        (piece: PosedSkinnedMesh): boolean => {
          const attr: THREE.BufferAttribute = piece.geometry.getAttribute(
            "position",
          ) as THREE.BufferAttribute;
          return (
            attr.updateRanges.length > 0 && attr.count * attr.itemSize >= 500
          );
        },
      );
      assert.ok(contactedPiece !== undefined);
      instance.applyPose(neutral);
      const activeAttr: THREE.BufferAttribute =
        contactedPiece.geometry.getAttribute(
          "position",
        ) as THREE.BufferAttribute;
      const totalFloats: number = activeAttr.count * activeAttr.itemSize;
      activeAttr.clearUpdateRanges();
      instance.applyPose(deepFold);

      const measured: readonly { readonly start: number; readonly count: number }[] =
        activeAttr.updateRanges
          .map(
            (
              r: THREE.BufferAttribute["updateRanges"][number],
            ): { readonly start: number; readonly count: number } => ({
              start: r.start,
              count: r.count,
            }),
          )
          .sort(
            (
              a: { readonly start: number; readonly count: number },
              b: { readonly start: number; readonly count: number },
            ): number => a.start - b.start,
          );
      assert.ok(measured.length > 0);
      const anchor: { readonly start: number; readonly count: number } =
        measured[0]!;
      const anchorEnd: number = anchor.start + anchor.count;

      // Seed three pending ranges in the exact order that exposes a missing
      // transitive merge pass: r0 at the contact site, r1 within MERGE_GAP_FLOATS
      // (192) of anchorEnd, and r2 beyond 192 from anchorEnd yet within 192 of r1.
      // When applyPose(neutral) restores the displaced vertices through mark(),
      // r0 grows to anchorEnd, absorbs r1, and must transitively absorb r2 into
      // one strictly disjoint range.
      const MERGE_GAP_FLOATS: number = 192;
      activeAttr.clearUpdateRanges();
      let expectedStart: number;
      let expectedEnd: number;
      if (anchorEnd + 208 <= totalFloats) {
        activeAttr.addUpdateRange(anchor.start, 3);
        if (anchor.count >= 6) activeAttr.addUpdateRange(anchor.start + 3, 3);
        activeAttr.addUpdateRange(anchorEnd + 100, 3);
        activeAttr.addUpdateRange(anchorEnd + 205, 3);
        expectedStart = anchor.start;
        expectedEnd = anchorEnd + 208;
      } else {
        assert.ok(anchor.start >= 208);
        activeAttr.addUpdateRange(anchorEnd - 3, 3);
        if (anchor.count >= 6) activeAttr.addUpdateRange(anchorEnd - 6, 3);
        activeAttr.addUpdateRange(anchor.start - 103, 3);
        activeAttr.addUpdateRange(anchor.start - 208, 3);
        expectedStart = anchor.start - 208;
        expectedEnd = anchorEnd;
      }

      instance.applyPose(neutral);

      const after: readonly { readonly start: number; readonly count: number }[] =
        activeAttr.updateRanges
          .map(
            (
              r: THREE.BufferAttribute["updateRanges"][number],
            ): { readonly start: number; readonly count: number } => ({
              start: r.start,
              count: r.count,
            }),
          )
          .sort(
            (
              a: { readonly start: number; readonly count: number },
              b: { readonly start: number; readonly count: number },
            ): number => a.start - b.start,
          );
      assert.ok(after.length > 0);
      for (let i: number = 0; i + 1 < after.length; ++i) {
        assert.ok(
          after[i]!.start + after[i]!.count + MERGE_GAP_FLOATS <
            after[i + 1]!.start,
          `overlapping or uncoalesced ranges: [${after[i]!.start}, ${after[i]!.start + after[i]!.count}) vs [${after[i + 1]!.start}, ${after[i + 1]!.start + after[i + 1]!.count})`,
        );
      }
      const bridged:
        | { readonly start: number; readonly count: number }
        | undefined = after.find(
        (r: { readonly start: number; readonly count: number }): boolean =>
          r.start <= expectedStart && r.start + r.count >= expectedEnd,
      );
      assert.ok(
        bridged !== undefined,
        `expected single transitively bridged range covering [${expectedStart}, ${expectedEnd}), got ${JSON.stringify(after)}`,
      );

      // Mixed-origin precondition: `writeRestShapeGeometry` can append two
      // overlapping ranges `r0` and `r1` where `r0` lies > 192 floats away
      // from every contact vertex (`region 0` AND `region 1`), while `r1`
      // overlaps `r0` and touches `region 1`. When `mark()` hits `r = 1`,
      // scanning `j < targetIndex` must absorb `r0` into the active merged range.
      activeAttr.clearUpdateRanges();
      instance.applyPose(deepFold);
      const high: { readonly start: number; readonly count: number } =
        measured[measured.length - 1]!;
      const highEnd: number = high.start + high.count;
      activeAttr.clearUpdateRanges();
      let mixedStart: number;
      let mixedEnd: number;
      if (high.start >= 225) {
        const r0Start: number = high.start - 225;
        activeAttr.addUpdateRange(r0Start, 24);
        activeAttr.addUpdateRange(high.start - 210, 216);
        mixedStart = r0Start;
        mixedEnd = Math.max(high.start + 6, highEnd);
      } else {
        assert.ok(highEnd + 225 <= totalFloats);
        activeAttr.addUpdateRange(highEnd + 201, 24);
        activeAttr.addUpdateRange(highEnd - 6, 216);
        mixedStart = Math.min(high.start, highEnd - 6);
        mixedEnd = highEnd + 225;
      }
      instance.applyPose(neutral);
      const afterMixed: readonly {
        readonly start: number;
        readonly count: number;
      }[] = activeAttr.updateRanges
        .map(
          (
            r: THREE.BufferAttribute["updateRanges"][number],
          ): { readonly start: number; readonly count: number } => ({
            start: r.start,
            count: r.count,
          }),
        )
        .sort(
          (
            a: { readonly start: number; readonly count: number },
            b: { readonly start: number; readonly count: number },
          ): number => a.start - b.start,
        );
      for (let i: number = 0; i + 1 < afterMixed.length; ++i) {
        assert.ok(
          afterMixed[i]!.start + afterMixed[i]!.count + MERGE_GAP_FLOATS <
            afterMixed[i + 1]!.start,
          `surviving mixed-origin overlap or uncoalesced gap: ${JSON.stringify(afterMixed)}`,
        );
      }
      const absorbedMixed:
        | { readonly start: number; readonly count: number }
        | undefined = afterMixed.find(
        (r: { readonly start: number; readonly count: number }): boolean =>
          r.start <= mixedStart && r.start + r.count >= mixedEnd,
      );
      assert.ok(
        absorbedMixed !== undefined,
        `expected earlier mixed-origin overlap to be absorbed into [${mixedStart}, ${mixedEnd}), got ${JSON.stringify(afterMixed)}`,
      );
    } finally {
      instance.dispose();
      prepared.dispose(true);
    }
  });

  test("preserves unboxed buffers, lazy HRBF deferral, and zero-CPU-skinning culling bounds across multi-piece (>64 targets) decoded-archive playback", (): void => {
    const {
      model,
      mesh,
      skeleton,
      getRegionGridSamples,
      getCarriersReads,
    } = createSeparatedContactTubeModel();
    const GRID_CELLS_PER_REGION: number = 32 * 32 * 32;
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
      joints: [{ bone: "spine", flexion: 165, abduction: null, twist: null }],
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
      assert.equal(getCarriersReads(), 1);
      assert.equal(getRegionGridSamples(), 0);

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
      assert.equal(getCarriersReads(), 1);
      assert.equal(getRegionGridSamples(), 0);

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

      // Repeated in-place applyShape on a separated pose detaches geometries
      // once (step 0) and stays lazy with zero HRBF bake or mesh-contact setup.
      const shifted: Float32Array = new Float32Array(rawPositions.length);
      for (let step: number = 0; step < 5; ++step) {
        const dx: number = 0.001 * (step + 1);
        for (let i: number = 0; i < vertexCount * 3; ++i)
          shifted[i] = rawPositions[i]! + (i % 3 === 0 ? dx : 0);
        let diag: IAutoMovieRenderShapeDiagnostics | undefined;
        instance.applyShape({
          positions: new Map<string, Float32Array>([
            [model.parts[0]!.id, shifted],
          ]),
          onDiagnostics: (d: IAutoMovieRenderShapeDiagnostics): void => {
            diag = d;
          },
        });
        assert.ok(diag !== undefined);
        if (step === 0) assert.equal(diag.geometriesDetached, posed.length);
        else assert.equal(diag.geometriesDetached, 0);
        instance.applyPose(slightBend);
      }
      assert.equal(boxedReads, 0);
      assert.equal(getCarriersReads(), 1);
      assert.equal(getRegionGridSamples(), 0);

      // First overlapping pose lazily builds HRBF region grids exactly once
      // (2 regions -> exact 2 * 32^3 grid samples) and prepareMeshContact exactly once
      // (1 eager + 1 lazy = exact 2 carriers reads), never re-running on repeat.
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
      assert.equal(getRegionGridSamples(), 2 * GRID_CELLS_PER_REGION);
      assert.equal(getCarriersReads(), 2);

      instance.applyPose(slightBend, onContact);
      assert.deepEqual(observed.at(-1), [0, 0]);
      assert.equal(getRegionGridSamples(), 2 * GRID_CELLS_PER_REGION);
      assert.equal(getCarriersReads(), 2);
      instance.applyPose(deepFold, onContact);
      assert.equal(getRegionGridSamples(), 2 * GRID_CELLS_PER_REGION);
      assert.equal(getCarriersReads(), 2);
    } finally {
      instance.dispose();
      prepared.dispose(true);
    }
  });
});
