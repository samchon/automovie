import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";
import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMoviePose,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IAutoMovieRenderModelInstance } from "../../scene/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderPreparedModel } from "../../scene/IAutoMovieRenderPreparedModel";
import type { IAutoMovieRenderShapeMorphDelta } from "../../scene/IAutoMovieRenderShapeMorphDelta";
import { applyEdgeMode } from "../render-modes/applyEdgeMode";
import { EDGE_SHELL_NAME } from "../render-modes/EDGE_SHELL_NAME";
import { CONTACT_BINDING } from "../skeletal-pose/CONTACT_BINDING";
import type { IContactBinding } from "../skeletal-pose/IContactBinding";
import type { IContactMesh } from "../skeletal-pose/IContactMesh";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { createSparseMorphUniforms } from "../skeletal-pose/createSparseMorphUniforms";
import { evaluateSparseMorphPosition } from "../skeletal-pose/evaluateSparseMorphPosition";
import { syncSparseMorphUniforms } from "../skeletal-pose/syncSparseMorphUniforms";
import { createMorphRegionTubeModel } from "../test/render/createMorphRegionTubeModel";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";
import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import { attachPreparedMeshBuffers } from "./attachPreparedMeshBuffers";
import { isMorphRegionMesh } from "./isMorphRegionMesh";
import { prepareSceneModel } from "./prepareSceneModel";
import { readSparseMorphLayout } from "./readSparseMorphLayout";

const IDENTITY_ROTATION: IAutoMovieTransform["rotation"] = {
  x: 0,
  y: 0,
  z: 0,
  w: 1,
};
const UNIT_SCALE: IAutoMovieTransform["scale"] = { x: 1, y: 1, z: 1 };

/** Widened rest shape: radius half again as wide, lifted 0.1 m. */
function widenedPositions(mesh: IAutoMovieMesh): number[] {
  const positions: number[] = Array.from(mesh.positions);
  for (let v: number = 0; v < positions.length; v += 3) {
    positions[v] = positions[v]! * 1.5;
    positions[v + 1] = positions[v + 1]! + 0.1;
    positions[v + 2] = positions[v + 2]! * 1.5;
  }
  return positions;
}

/** Radial outward unit normals of the widened tube, in source vertex order. */
function radialNormals(positions: number[]): number[] {
  const normals: number[] = new Array<number>(positions.length).fill(0);
  for (let v: number = 0; v < positions.length; v += 3) {
    const length: number = Math.hypot(positions[v]!, positions[v + 2]!) || 1;
    normals[v] = positions[v]! / length;
    normals[v + 2] = positions[v + 2]! / length;
  }
  return normals;
}

/**
 * Independent area-weighted normal oracle computed through Three.js's own
 * indexed `BufferGeometry.computeVertexNormals` over the source topology.
 *
 * On an open triangulated tube with asymmetric quad diagonals `(a,c,b),(b,c,d)`,
 * open boundary rings (ring 0 and ring 16) have unequal incident triangle counts
 * on either side of each meridian, tilting exact area-weighted normals slightly
 * from radial while interior rings (rings 1..15) remain exact radial.
 */
function threeAreaWeightedNormalOracle(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): Float32Array {
  const geo: THREE.BufferGeometry = new THREE.BufferGeometry();
  geo.setAttribute(
    "position",
    new THREE.BufferAttribute(Float32Array.from(positions), 3),
  );
  geo.setIndex(Array.from(indices));
  geo.computeVertexNormals();
  const out: Float32Array = Float32Array.from(
    geo.getAttribute("normal").array as Float32Array,
  );
  geo.dispose();
  return out;
}

/** The drawn pieces of the tube part: the part mesh and its region pieces. */
function piecesOf(instance: IAutoMovieRenderModelInstance): PosedSkinnedMesh[] {
  const part: PosedSkinnedMesh = instance.model.parts.get(
    "tube",
  ) as PosedSkinnedMesh;
  return [part, ...part.children.filter(isMorphRegionMesh)];
}

/** Every piece's rest position buffer reads the update at its source vertex. */
function compareRest(
  instance: IAutoMovieRenderModelInstance,
  positions: ArrayLike<number>,
): void {
  for (const piece of piecesOf(instance)) {
    const attribute:
      | THREE.BufferAttribute
      | THREE.InterleavedBufferAttribute = piece.geometry.getAttribute(
      "position",
    );
    const map: Int32Array | undefined =
      piece.geometry.userData.automovieSourceVertices;
    for (let local: number = 0; local < attribute.count; ++local) {
      const source: number = map?.[local] ?? local;
      assert.ok(
        Math.abs(attribute.getX(local) - positions[3 * source]!) < 1e-6 &&
          Math.abs(attribute.getY(local) - positions[3 * source + 1]!) < 1e-6 &&
          Math.abs(attribute.getZ(local) - positions[3 * source + 2]!) < 1e-6,
        `rest vertex ${source}`,
      );
    }
  }
}

/** Every piece's posed vertex reads the reference at its source vertex. */
function comparePosed(
  instance: IAutoMovieRenderModelInstance,
  positions: ArrayLike<number>,
): void {
  instance.model.object.updateMatrixWorld(true);
  const point: THREE.Vector3 = new THREE.Vector3();
  const reference: THREE.Vector3 = new THREE.Vector3();
  for (const piece of piecesOf(instance)) {
    const attribute:
      | THREE.BufferAttribute
      | THREE.InterleavedBufferAttribute = piece.geometry.getAttribute(
      "position",
    );
    const map: Int32Array | undefined =
      piece.geometry.userData.automovieSourceVertices;
    for (let local: number = 0; local < attribute.count; ++local) {
      const source: number = map?.[local] ?? local;
      piece.getVertexPosition(local, point);
      reference.set(
        positions[3 * source]!,
        positions[3 * source + 1]!,
        positions[3 * source + 2]!,
      );
      assert.ok(
        point.distanceTo(reference) < 1e-5,
        `posed vertex ${source}`,
      );
    }
  }
}

describe("prepareApplyShape rest-shape updates (#5154)", (): void => {
  test("rewrites rest positions in place and recomputes normals, matching a fresh preparation", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const geometry = model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    const update: number[] = widenedPositions(mesh);
    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const a: IAutoMovieRenderModelInstance = template.instantiate();
    const freshModel: IAutoMovieModel = createMorphRegionTubeModel();
    const freshGeometry = freshModel.parts[0]!.geometry;
    assert.equal(freshGeometry.type, "mesh");
    freshGeometry.mesh.positions = update.slice();
    const freshTemplate: IAutoMovieRenderPreparedModel =
      prepareSceneModel(freshModel);
    const fresh: IAutoMovieRenderModelInstance = freshTemplate.instantiate();
    try {
      a.applyShape({ positions: new Map([["tube", update]]) });

      // The pieces detached from the template geometry; a sibling instance
      // instantiated afterwards still shares and reads the prepared shape.
      const sibling: IAutoMovieRenderModelInstance = template.instantiate();
      const [first, second] = [piecesOf(a), piecesOf(sibling)];
      first.forEach((piece: PosedSkinnedMesh, k: number): void => {
        assert.notStrictEqual(piece.geometry, second[k]!.geometry);
      });
      compareRest(sibling, mesh.positions);
      sibling.dispose();

      // Rest buffers hold the update at every copy of every source vertex.
      compareRest(a, update);

      // Omitted normals recompute area weighted over the source topology:
      // compare every vertex (boundary rings, interior rings, and seam
      // duplicates across split morph pieces) against Three.js's own
      // computeVertexNormals oracle, and verify interior rings stay exact radial.
      const oracleNormals: Float32Array = threeAreaWeightedNormalOracle(
        update,
        mesh.indices!,
      );
      const radial: number[] = radialNormals(update);
      const seenBySource: Map<number, [number, number, number]> = new Map();
      const sides: number = 16;
      const rings: number = 17;
      for (const piece of piecesOf(a)) {
        const attribute:
          | THREE.BufferAttribute
          | THREE.InterleavedBufferAttribute =
          piece.geometry.getAttribute("normal");
        const map: Int32Array | undefined =
          piece.geometry.userData.automovieSourceVertices;
        for (let local: number = 0; local < attribute.count; ++local) {
          const source: number = map?.[local] ?? local;
          const nx: number = attribute.getX(local);
          const ny: number = attribute.getY(local);
          const nz: number = attribute.getZ(local);
          const length: number = Math.hypot(nx, ny, nz);
          assert.ok(Math.abs(length - 1) < 1e-5, `normal length ${source}`);
          assert.ok(Math.abs(ny) < 1e-6, `normal y ${source}`);
          assert.ok(
            Math.abs(nx - oracleNormals[3 * source]!) < 1e-5 &&
              Math.abs(ny - oracleNormals[3 * source + 1]!) < 1e-5 &&
              Math.abs(nz - oracleNormals[3 * source + 2]!) < 1e-5,
            `area-weighted normal oracle ${source}`,
          );
          const ring: number = Math.floor(source / sides);
          if (ring > 0 && ring < rings - 1) {
            assert.ok(
              Math.abs(nx - radial[3 * source]!) < 1e-4 &&
                Math.abs(nz - radial[3 * source + 2]!) < 1e-4,
              `interior radial normal direction ${source}`,
            );
          }
          // Seam duplicates across split pieces must receive identical normals.
          const prev: [number, number, number] | undefined =
            seenBySource.get(source);
          if (prev === undefined) seenBySource.set(source, [nx, ny, nz]);
          else {
            assert.equal(nx, prev[0], `seam duplicate normal x ${source}`);
            assert.equal(ny, prev[1], `seam duplicate normal y ${source}`);
            assert.equal(nz, prev[2], `seam duplicate normal z ${source}`);
          }
        }
      }

      // A neutral pose reproduces the widened shape, bit close to a model
      // prepared from the widened arrays outright.
      const neutral: IAutoMoviePose = {
        skeleton: "tube-rig",
        root: null,
        joints: [],
      };
      a.applyPose(neutral);
      fresh.applyPose(neutral);
      comparePosed(a, update);
      comparePosed(fresh, update);
      const pa: THREE.Vector3 = new THREE.Vector3();
      const pf: THREE.Vector3 = new THREE.Vector3();
      const [pieceA, pieceF] = [piecesOf(a)[0]!, piecesOf(fresh)[0]!];
      for (
        let local: number = 0;
        local < pieceA.geometry.getAttribute("position").count;
        ++local
      ) {
        pieceA.getVertexPosition(local, pa);
        pieceF.getVertexPosition(local, pf);
        assert.ok(pa.distanceTo(pf) < 1e-6, `equivalence vertex ${local}`);
      }
    } finally {
      a.dispose();
      fresh.dispose();
      template.dispose(true);
      freshTemplate.dispose(true);
    }
  });

  test("isolates siblings and the template, reusing detached geometry on repeat updates", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const geometry = model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const a: IAutoMovieRenderModelInstance = template.instantiate();
    const b: IAutoMovieRenderModelInstance = template.instantiate();
    try {
      const first: number[] = widenedPositions(mesh);
      a.applyShape({ positions: new Map([["tube", first]]) });

      // The sibling keeps sharing the prepared geometry and shape.
      const [piecesA, piecesB] = [piecesOf(a), piecesOf(b)];
      piecesA.forEach((piece: PosedSkinnedMesh, k: number): void => {
        assert.notStrictEqual(piece.geometry, piecesB[k]!.geometry);
      });
      compareRest(b, mesh.positions);

      // A second update rewrites the owned buffers: the geometry objects
      // stay, so no further allocation or clone happens at drag rate.
      const detached: THREE.BufferGeometry[] = piecesA.map(
        (piece: PosedSkinnedMesh): THREE.BufferGeometry => piece.geometry,
      );
      const second: number[] = widenedPositions(mesh).map(
        (x: number, i: number): number => (i % 3 === 1 ? x : x * 1.1),
      );
      a.applyShape({ positions: new Map([["tube", second]]) });
      piecesOf(a).forEach((piece: PosedSkinnedMesh, k: number): void => {
        assert.strictEqual(piece.geometry, detached[k]);
      });
      compareRest(a, second);
      compareRest(b, mesh.positions);

      // Disposing the reshaped instance does not disturb the sibling.
      a.dispose();
      assert.throws(
        () => a.applyShape({ positions: new Map([["tube", second]]) }),
        /disposed/,
      );
      const pose: IAutoMoviePose = {
        skeleton: "tube-rig",
        root: null,
        joints: [{ bone: "spine", flexion: 30, abduction: null, twist: null }],
      };
      b.applyPose(pose);
      compareRest(b, mesh.positions);
    } finally {
      b.dispose();
      template.dispose(true);
    }
  });

  test("moves bone rest frames through inverse binds and the rebound pose writer", (): void => {
    const model: IAutoMovieModel = createSkinnedTubeModel();
    const geometry = model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    const movedRest: IAutoMovieTransform = {
      translation: { x: 0, y: 1.3, z: 0 },
      rotation: IDENTITY_ROTATION,
      scale: UNIT_SCALE,
    };
    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const a: IAutoMovieRenderModelInstance = template.instantiate();
    const patchedModel: IAutoMovieModel = createSkinnedTubeModel();
    patchedModel.skeleton!.bones[1]!.rest = movedRest;
    const patchedTemplate: IAutoMovieRenderPreparedModel =
      prepareSceneModel(patchedModel);
    const reference: IAutoMovieRenderModelInstance =
      patchedTemplate.instantiate();
    try {
      const piece: PosedSkinnedMesh = a.model.parts.get(
        "tube",
      ) as PosedSkinnedMesh;
      assert.ok(Math.abs(piece.skeleton.boneInverses[0]!.elements[13]!) < 1e-7);
      assert.ok(
        Math.abs(piece.skeleton.boneInverses[1]!.elements[13]! + 1) < 1e-7,
      );
      a.applyShape({ restTransforms: { spine: movedRest } });

      // The rest translation persists on the live bone, and the inverse bind
      // follows it without disturbing the neutral articulation.
      const spine: THREE.Object3D | undefined = a.model.bones.get("spine");
      assert.ok(spine);
      assert.equal(spine.position.y, 1.3);
      assert.ok(
        Math.abs(piece.skeleton.boneInverses[1]!.elements[13]! + 1.3) < 1e-7,
      );
      assert.ok(Math.abs(piece.skeleton.boneInverses[0]!.elements[13]!) < 1e-7);
      const neutral: IAutoMoviePose = {
        skeleton: "tube-rig",
        root: null,
        joints: [],
      };
      a.applyPose(neutral);
      comparePosed(a, mesh.positions);

      // The rebound pose writer articulates about the moved joint centre,
      // matching a rig prepared around the moved rest frame outright.
      const bent: IAutoMoviePose = {
        skeleton: "tube-rig",
        root: null,
        joints: [{ bone: "spine", flexion: 60, abduction: null, twist: null }],
      };
      a.applyPose(bent);
      reference.applyPose(bent);
      const pieceReference: PosedSkinnedMesh = reference.model.parts.get(
        "tube",
      ) as PosedSkinnedMesh;
      a.model.object.updateMatrixWorld(true);
      reference.model.object.updateMatrixWorld(true);
      const pa: THREE.Vector3 = new THREE.Vector3();
      const pr: THREE.Vector3 = new THREE.Vector3();
      const count: number = piece.geometry.getAttribute("position").count;
      for (let local: number = 0; local < count; ++local) {
        piece.getVertexPosition(local, pa);
        pieceReference.getVertexPosition(local, pr);
        assert.ok(pa.distanceTo(pr) < 1e-6, `articulation vertex ${local}`);
      }
    } finally {
      a.dispose();
      reference.dispose();
      template.dispose(true);
      patchedTemplate.dispose(true);
    }
  });

  test("rebases contact write bases onto the new rest shape", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const geometry = model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    mesh.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };
    const update: number[] = widenedPositions(mesh);
    const normals: number[] = radialNormals(update);
    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const a: IAutoMovieRenderModelInstance = template.instantiate();
    const neutral: IAutoMoviePose = {
      skeleton: "tube-rig",
      root: null,
      joints: [],
    };
    try {
      a.applyShape({
        positions: new Map([["tube", update]]),
        normals: new Map([["tube", normals]]),
      });
      a.applyPose({
        ...neutral,
        joints: [{ bone: "spine", flexion: 150, abduction: null, twist: null }],
      });
      a.applyPose(neutral);
      // The projection's restore writes the rebased rest, not the prepared
      // bake: displaced vertices land back on the widened shape.
      comparePosed(a, update);
      for (const piece of piecesOf(a)) {
        const attribute:
          | THREE.BufferAttribute
          | THREE.InterleavedBufferAttribute =
          piece.geometry.getAttribute("normal");
        const map: Int32Array | undefined =
          piece.geometry.userData.automovieSourceVertices;
        for (let local: number = 0; local < attribute.count; ++local) {
          const source: number = map?.[local] ?? local;
          assert.ok(
            Math.abs(attribute.getX(local) - normals[3 * source]!) < 1e-5 &&
              Math.abs(attribute.getY(local) - normals[3 * source + 1]!) <
                1e-5 &&
              Math.abs(attribute.getZ(local) - normals[3 * source + 2]!) < 1e-5,
            `restored normal ${source}`,
          );
        }
      }
    } finally {
      a.dispose();
      template.dispose(true);
    }
  });

  test("transports sparse CSR morph deltas in place with sibling isolation and <=1e-6 m parity", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const geometry = model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    const scaleFactor: number = 1.5;
    const widened: number[] = widenedPositions(mesh);

    // Scale both targets' deltas by 1.5x to simulate tangent-frame transport.
    const scaledTargets: IAutoMovieRenderShapeMorphDelta[] = mesh.targets!.map(
      (target): IAutoMovieRenderShapeMorphDelta => ({
        name: target.name,
        indices: target.indices ?? null,
        positions: Float32Array.from(
          target.positions,
          (v: number): number => v * scaleFactor,
        ),
        normals: null,
      }),
    );

    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const live: IAutoMovieRenderModelInstance = template.instantiate();
    const sibling: IAutoMovieRenderModelInstance = template.instantiate();

    // Independent reference model built from scratch with widened positions + scaled targets.
    const refModel: IAutoMovieModel = createMorphRegionTubeModel();
    const refGeo = refModel.parts[0]!.geometry;
    assert.equal(refGeo.type, "mesh");
    refGeo.mesh.positions = widened.slice();
    refGeo.mesh.targets = refGeo.mesh.targets!.map((target, idx) => ({
      ...target,
      positions: Float32Array.from(scaledTargets[idx]!.positions),
    }));
    const refTemplate: IAutoMovieRenderPreparedModel =
      prepareSceneModel(refModel);
    const reference: IAutoMovieRenderModelInstance = refTemplate.instantiate();

    try {
      const bentPose: IAutoMoviePose = {
        skeleton: "tube-rig",
        root: null,
        joints: [{ bone: "spine", flexion: 60, abduction: null, twist: null }],
      };
      live.applyPose(bentPose);
      sibling.applyPose(bentPose);
      reference.applyPose(bentPose);

      live.applyShape({
        positions: new Map([["tube", widened]]),
        morphDeltas: new Map([["tube", scaledTargets]]),
      });

      // Every morphed piece on `live` detached its CSR layout from `sibling`
      // while sharing immutable offset textures.
      const livePieces: PosedSkinnedMesh[] = piecesOf(live);
      const siblingPieces: PosedSkinnedMesh[] = piecesOf(sibling);
      const refPieces: PosedSkinnedMesh[] = piecesOf(reference);
      let morphedPieceCount: number = 0;
      const uniforms = createSparseMorphUniforms();

      live.model.object.updateMatrixWorld(true);
      reference.model.object.updateMatrixWorld(true);

      const pLive: THREE.Vector3 = new THREE.Vector3();
      const pRef: THREE.Vector3 = new THREE.Vector3();
      const pMorph: THREE.Vector3 = new THREE.Vector3();

      for (let k: number = 0; k < livePieces.length; ++k) {
        const lp: PosedSkinnedMesh = livePieces[k]!;
        const sp: PosedSkinnedMesh = siblingPieces[k]!;
        const rp: PosedSkinnedMesh = refPieces[k]!;
        const lLayout: ISparseMorphLayout | undefined = readSparseMorphLayout(
          lp.geometry,
        );
        const sLayout: ISparseMorphLayout | undefined = readSparseMorphLayout(
          sp.geometry,
        );
        if (lLayout !== undefined && sLayout !== undefined) {
          morphedPieceCount += 1;
          assert.notStrictEqual(lLayout, sLayout);
          assert.notStrictEqual(
            lLayout.posEntryTexture,
            sLayout.posEntryTexture,
          );
          assert.strictEqual(
            lLayout.posOffsetTexture,
            sLayout.posOffsetTexture,
          );
          // Uniform sync binds the detached instance entry texture (GPU path).
          syncSparseMorphUniforms(
            uniforms,
            lp.geometry,
            lp.morphTargetInfluences,
          );
          assert.strictEqual(
            uniforms.automovieMorphPosEntries.value,
            lLayout.posEntryTexture,
          );
          // Verify GPU-order sparse morph evaluation matches the reference layout.
          const posAttr = lp.geometry.getAttribute("position");
          const rLayout: ISparseMorphLayout | undefined = readSparseMorphLayout(
            rp.geometry,
          );
          assert.ok(rLayout !== undefined);
          for (let v: number = 0; v < posAttr.count; ++v) {
            const pLiveMorphed = evaluateSparseMorphPosition(
              lLayout,
              v,
              posAttr.getX(v),
              posAttr.getY(v),
              posAttr.getZ(v),
              lp.morphTargetInfluences ?? [],
              pMorph,
            ).clone();
            const pRefMorphed = evaluateSparseMorphPosition(
              rLayout,
              v,
              rp.geometry.getAttribute("position").getX(v),
              rp.geometry.getAttribute("position").getY(v),
              rp.geometry.getAttribute("position").getZ(v),
              rp.morphTargetInfluences ?? [],
              pMorph,
            );
            assert.ok(
              pLiveMorphed.distanceTo(pRefMorphed) <= 1e-6,
              `sparse morph parity piece ${k} vertex ${v}`,
            );
          }
        }
        // Full posed+morphed CPU parity <= 1e-6 m against fresh preparation.
        const count: number = lp.geometry.getAttribute("position").count;
        for (let v: number = 0; v < count; ++v) {
          lp.getVertexPosition(v, pLive);
          rp.getVertexPosition(v, pRef);
          assert.ok(
            pLive.distanceTo(pRef) <= 1e-6,
            `concurrent pose+morph+shape parity piece ${k} vertex ${v}`,
          );
        }
      }
      assert.ok(morphedPieceCount >= 2);

      // Morph-deltas-only update still invalidates CPU pose cache without
      // rewriting rest positions.
      const doubleTargets: IAutoMovieRenderShapeMorphDelta[] = mesh.targets!.map(
        (target): IAutoMovieRenderShapeMorphDelta => ({
          name: target.name,
          indices: target.indices ?? null,
          positions: Float32Array.from(
            target.positions,
            (v: number): number => v * 2.0,
          ),
          normals: null,
        }),
      );
      const beforeOnlyDelta: THREE.Vector3 = new THREE.Vector3();
      const afterOnlyDelta: THREE.Vector3 = new THREE.Vector3();
      const morphedPiece: PosedSkinnedMesh = livePieces.find(
        (p: PosedSkinnedMesh): boolean =>
          readSparseMorphLayout(p.geometry) !== undefined,
      )!;
      const posAttrBefore = morphedPiece.geometry.getAttribute(
        "position",
      ) as THREE.BufferAttribute;
      const posVersionBefore: number = posAttrBefore.version;
      const layoutBefore: ISparseMorphLayout = readSparseMorphLayout(
        morphedPiece.geometry,
      )!;
      const layoutVersionBefore: number = layoutBefore.version;
      // Region-local vertex zero can belong to an unmorphed boundary ring.
      const targetVertex: number = layoutBefore.posOffsets.findIndex(
        (offset: number, i: number): boolean =>
          i < layoutBefore.vertexCount && offset < layoutBefore.posOffsets[i + 1]!,
      );
      assert.ok(targetVertex >= 0);
      const entryTexVersionBefore: number = layoutBefore.posEntryTexture.version;
      morphedPiece.getVertexPosition(targetVertex, beforeOnlyDelta);
      live.applyShape({
        morphDeltas: new Map([["tube", doubleTargets]]),
      });
      // `morphDeltas`-only updates bump `layout.version` + `posEntryTexture.version`
      // without forcing a redundant rest-position VBO re-upload.
      assert.equal(posAttrBefore.version, posVersionBefore);
      assert.equal(layoutBefore.version, layoutVersionBefore + 1);
      assert.equal(layoutBefore.posEntryTexture.version, entryTexVersionBefore + 1);
      morphedPiece.getVertexPosition(targetVertex, afterOnlyDelta);
      assert.ok(
        beforeOnlyDelta.distanceTo(afterOnlyDelta) > 1e-4,
        "morphDeltas-only update must invalidate cached posed vertices",
      );

      // Sibling remains untouched by live's morph delta edits.
      compareRest(sibling, mesh.positions);
    } finally {
      live.dispose();
      sibling.dispose();
      reference.dispose();
      template.dispose(true);
      refTemplate.dispose(true);
    }
  });

  test("runs 1,000 consecutive slider updates with zero GPU resource leaks and clean disposal", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const geometry = model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const live: IAutoMovieRenderModelInstance = template.instantiate();
    const sibling: IAutoMovieRenderModelInstance = template.instantiate();

    const posBuffer: Float32Array = Float32Array.from(mesh.positions);
    const deltaBuffers: Float32Array[] = mesh.targets!.map((target) =>
      Float32Array.from(target.positions),
    );
    const morphUpdates: IAutoMovieRenderShapeMorphDelta[] = mesh.targets!.map(
      (target, idx): IAutoMovieRenderShapeMorphDelta => ({
        name: target.name,
        indices: target.indices ?? null,
        positions: deltaBuffers[idx]!,
        normals: null,
      }),
    );

    try {
      let initialGeometries: THREE.BufferGeometry[] = [];
      let initialPositionAttrs: THREE.BufferAttribute[] = [];
      let initialLayouts: (ISparseMorphLayout | undefined)[] = [];
      let initialTextures: (THREE.DataTexture | undefined)[] = [];

      for (let step: number = 0; step < 1000; ++step) {
        const s: number = 0.85 + 0.3 * ((step % 20) / 19);
        for (let i: number = 0; i < mesh.positions.length; i += 3) {
          posBuffer[i] = mesh.positions[i]! * s;
          posBuffer[i + 1] = mesh.positions[i + 1]! * (0.95 + 0.1 * ((step % 10) / 9));
          posBuffer[i + 2] = mesh.positions[i + 2]! * s;
        }
        for (let t: number = 0; t < mesh.targets!.length; ++t) {
          const src: ArrayLike<number> = mesh.targets![t]!.positions;
          const dst: Float32Array = deltaBuffers[t]!;
          for (let i: number = 0; i < src.length; ++i) dst[i] = src[i]! * s;
        }
        live.applyShape({
          positions: new Map([["tube", posBuffer]]),
          morphDeltas: new Map([["tube", morphUpdates]]),
          restTransforms: {
            spine: {
              translation: { x: 0, y: 0.95 + 0.1 * ((step % 10) / 9), z: 0 },
              rotation: IDENTITY_ROTATION,
              scale: UNIT_SCALE,
            },
          },
        });
        if (step === 0) {
          const pieces: PosedSkinnedMesh[] = piecesOf(live);
          initialGeometries = pieces.map((p) => p.geometry);
          initialPositionAttrs = pieces.map(
            (p) => p.geometry.getAttribute("position") as THREE.BufferAttribute,
          );
          initialLayouts = pieces.map((p) => readSparseMorphLayout(p.geometry));
          initialTextures = initialLayouts.map((l) => l?.posEntryTexture);
        } else if (step % 100 === 99) {
          const pieces: PosedSkinnedMesh[] = piecesOf(live);
          pieces.forEach((p: PosedSkinnedMesh, k: number): void => {
            assert.strictEqual(p.geometry, initialGeometries[k]);
            assert.strictEqual(
              p.geometry.getAttribute("position"),
              initialPositionAttrs[k],
            );
            const layout: ISparseMorphLayout | undefined =
              readSparseMorphLayout(p.geometry);
            assert.strictEqual(layout, initialLayouts[k]);
            assert.strictEqual(layout?.posEntryTexture, initialTextures[k]);
          });
        }
      }

      // Disposing the 1,000-step instance leaves sibling intact.
      live.dispose();
      assert.equal(live.disposed, true);
      assert.equal(template.liveInstanceCount, 1);
      compareRest(sibling, mesh.positions);
    } finally {
      live.dispose();
      sibling.dispose();
      template.dispose(true);
    }
  });

  test("refuses malformed updates and skeleton-less rigs before rewriting", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const geometry = model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const a: IAutoMovieRenderModelInstance = template.instantiate();
    const update: number[] = widenedPositions(mesh);
    const rest: IAutoMovieTransform = {
      translation: { x: 0, y: 1, z: 0 },
      rotation: IDENTITY_ROTATION,
      scale: UNIT_SCALE,
    };
    try {
      assert.throws(
        () =>
          a.applyShape({
            positions: new Map([["tube", update.slice(0, update.length - 3)]]),
          }),
        /components/,
      );
      assert.throws(
        () =>
          a.applyShape({
            normals: new Map([["tube", radialNormals(update)]]),
          }),
        /without positions/,
      );
      assert.throws(
        () => a.applyShape({ positions: new Map([["missing", update]]) }),
        /missing part "missing"/,
      );
      assert.throws(
        () =>
          a.applyShape({
            restTransforms: { leftUpperArm: rest },
          }),
        /missing bone "leftUpperArm"/,
      );
      assert.throws(
        () =>
          a.applyShape({
            restFrames: {
              leftUpperArm: { abduction: { sign: 1, neutral: 10 } },
            },
          }),
        /restFrames references missing bone "leftUpperArm"/,
      );
      assert.throws(
        () =>
          a.applyShape({
            morphDeltas: new Map([
              [
                "tube",
                [
                  {
                    name: "lower",
                    indices: [mesh.positions.length / 3],
                    positions: new Float32Array(3),
                  },
                ],
              ],
            ]),
          }),
        /out of range/,
      );
      assert.throws(
        () =>
          a.applyShape({
            morphDeltas: new Map([
              [
                "tube",
                [
                  {
                    name: "nonexistent",
                    indices: null,
                    positions: new Float32Array(mesh.positions.length),
                  },
                ],
              ],
            ]),
          }),
        /missing morph target "nonexistent"/,
      );
      assert.throws(
        () =>
          a.applyShape({
            morphDeltas: new Map([
              [
                "tube",
                [
                  {
                    name: "lower",
                    indices: [0, 1],
                    positions: new Float32Array(3),
                  },
                ],
              ],
            ]),
          }),
        /expected 6/,
      );
      // Rejected calls never detached geometry; empty update is a no-op.
      const before: THREE.BufferGeometry = piecesOf(a)[0]!.geometry;
      a.applyShape({});
      assert.strictEqual(piecesOf(a)[0]!.geometry, before);
      compareRest(a, mesh.positions);
    } finally {
      a.dispose();
      template.dispose(true);
    }

    const rigidModel: IAutoMovieModel = {
      id: "rigid",
      name: "rigid",
      origin: "generated",
      skeleton: null,
      materials: [],
      parts: [
        {
          id: "shell",
          name: "shell",
          geometry: {
            type: "mesh",
            mesh: {
              positions: [0.1, 1.0, 0.2, 0.1, 0.8, 0.2, 0.0, 0.9, 0.3],
              normals: null,
              uvs: null,
              indices: [0, 1, 2],
              skin: null,
            },
          },
          material: null,
          attachedBone: null,
          transform: null,
        },
      ],
      asset: null,
      body: null,
    };
    const rigidTemplate: IAutoMovieRenderPreparedModel =
      prepareSceneModel(rigidModel);
    const rigid: IAutoMovieRenderModelInstance = rigidTemplate.instantiate();
    try {
      assert.throws(
        () => rigid.applyShape({ restTransforms: { hips: rest } }),
        /no skeleton/,
      );
      assert.throws(
        () =>
          rigid.applyShape({
            restFrames: {
              leftUpperArm: { abduction: { sign: 1, neutral: 10 } },
            },
          }),
        /no skeleton/,
      );
      // Positions still rewrite on a skeleton-less model.
      rigid.applyShape({
        positions: new Map([
          ["shell", [0.2, 1.1, 0.3, 0.2, 0.9, 0.3, 0.1, 1.0, 0.4]],
        ]),
      });
      const shell: THREE.Mesh = rigid.model.parts.get("shell") as THREE.Mesh;
      assert.ok(
        Math.abs(shell.geometry.getAttribute("position").getX(0) - 0.2) < 1e-7,
      );
    } finally {
      rigid.dispose();
      rigidTemplate.dispose(true);
    }
  });

  test("rejects nonzero out-of-support dense and sparse morphDeltas (position and normal) before mutation with sibling isolation", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const geometry = model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    // The lower ring has position support but no normal entries.
    const vertexCount: number = mesh.positions.length / 3;
    const outOfSupportVertex: number = vertexCount - 1;
    const inSupportVertex: number = mesh.targets![0]!.indices![0]!;

    // Give the same vertex normal support on a separate target.
    mesh.targets!.push({
      name: "normalPin",
      indices: [inSupportVertex],
      positions: [0.01, 0, 0],
      normals: [0.25, 0, 0],
    });

    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const live: IAutoMovieRenderModelInstance = template.instantiate();
    const sibling: IAutoMovieRenderModelInstance = template.instantiate();
    const widened: number[] = widenedPositions(mesh);
    const movedRest: IAutoMovieTransform = {
      translation: { x: 0, y: 1.25, z: 0 },
      rotation: IDENTITY_ROTATION,
      scale: UNIT_SCALE,
    };

    try {
      const initialGeometries: THREE.BufferGeometry[] = piecesOf(live).map(
        (p: PosedSkinnedMesh): THREE.BufferGeometry => p.geometry,
      );
      const initialSpineY: number = live.model.bones.get("spine")!.position.y;

      // 1. Sparse out-of-support nonzero position delta (paired with valid positions/restTransforms).
      assert.throws(
        () =>
          live.applyShape({
            positions: new Map([["tube", widened]]),
            restTransforms: { spine: movedRest },
            morphDeltas: new Map([
              [
                "tube",
                [
                  {
                    name: "lower",
                    indices: [inSupportVertex, outOfSupportVertex],
                    positions: new Float32Array([0.02, 0, 0, 0.05, 0, 0]),
                    normals: null,
                  },
                ],
              ],
            ]),
          }),
        /outside the template CSR sparse morph support/,
      );

      // 2. Dense out-of-support nonzero position delta.
      const denseBadPos: Float32Array = new Float32Array(mesh.positions.length);
      denseBadPos[3 * outOfSupportVertex] = 0.03;
      assert.throws(
        () =>
          live.applyShape({
            positions: new Map([["tube", widened]]),
            morphDeltas: new Map([
              [
                "tube",
                [
                  {
                    name: "lower",
                    indices: null,
                    positions: denseBadPos,
                    normals: null,
                  },
                ],
              ],
            ]),
          }),
        /outside the template CSR sparse morph support/,
      );

      // 3. Sparse out-of-support nonzero normal delta on a target whose template has no normal CSR entries.
      assert.throws(
        () =>
          live.applyShape({
            morphDeltas: new Map([
              [
                "tube",
                [
                  {
                    name: "lower",
                    indices: [inSupportVertex],
                    positions: new Float32Array([0.01, 0, 0]),
                    normals: new Float32Array([0.1, 0, 0]),
                  },
                ],
              ],
            ]),
          }),
        /nonzero normal delta.*outside the template CSR sparse morph support/,
      );

      // 4. A dense update cannot extend the normal pin to another vertex.
      const denseBadNormPos: Float32Array = new Float32Array(mesh.positions.length);
      denseBadNormPos[3 * inSupportVertex] = 0.02;
      const denseBadNorm: Float32Array = new Float32Array(mesh.positions.length);
      denseBadNorm[3 * inSupportVertex] = 0.25;
      denseBadNorm[3 * outOfSupportVertex] = 0.1;
      assert.throws(
        () =>
          live.applyShape({
            morphDeltas: new Map([
              [
                "tube",
                [
                  {
                    name: "normalPin",
                    indices: null,
                    positions: denseBadNormPos,
                    normals: denseBadNorm,
                  },
                ],
              ],
            ]),
          }),
        /nonzero normal delta.*outside the template CSR sparse morph support/,
      );

      // Every rejected update left geometry un-detached, rest transforms untouched, and sibling isolated.
      piecesOf(live).forEach((piece: PosedSkinnedMesh, k: number): void => {
        assert.strictEqual(piece.geometry, initialGeometries[k]);
      });
      assert.equal(live.model.bones.get("spine")!.position.y, initialSpineY);
      compareRest(live, mesh.positions);
      compareRest(sibling, mesh.positions);

      // 5. Dense update with zeros outside support and nonzeros strictly inside support succeeds cleanly.
      const denseValidPos: Float32Array = new Float32Array(mesh.positions.length);
      denseValidPos[3 * inSupportVertex] = 0.04;
      const denseValidNorm: Float32Array = new Float32Array(mesh.positions.length);
      denseValidNorm[3 * inSupportVertex] = 0.5;
      live.applyShape({
        morphDeltas: new Map([
          [
            "tube",
            [
              {
                name: "normalPin",
                indices: null,
                positions: denseValidPos,
                normals: denseValidNorm,
              },
            ],
          ],
        ]),
      });
      compareRest(sibling, mesh.positions);
    } finally {
      live.dispose();
      sibling.dispose();
      template.dispose(true);
    }
  });

  test("isolates contact write bases from mutated caller scratch buffers and skips contact re-instantiation across rig drags", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const geometry = model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    mesh.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };

    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const live: IAutoMovieRenderModelInstance = template.instantiate();
    const neutral: IAutoMoviePose = {
      skeleton: "tube-rig",
      root: null,
      joints: [],
    };
    const bent: IAutoMoviePose = {
      ...neutral,
      joints: [{ bone: "spine", flexion: 150, abduction: null, twist: null }],
    };

    try {
      // Count any re-invocation of CONTACT_BINDING during rig drags (must remain 0).
      let contactBindCalls: number = 0;
      const partMesh: IContactMesh = live.model.parts.get("tube") as IContactMesh;
      const origBind: IContactBinding | null | undefined =
        partMesh[CONTACT_BINDING];
      assert.ok(typeof origBind === "function");
      partMesh[CONTACT_BINDING] = (axes) => {
        ++contactBindCalls;
        return origBind(axes);
      };

      // First enter a bent pose with active strain offsets.
      live.applyPose(bent);

      // Reshape with reusable caller scratch buffers, then immediately clobber them!
      const posScratch: Float32Array = Float32Array.from(widenedPositions(mesh));
      const normScratch: Float32Array = Float32Array.from(
        radialNormals(Array.from(posScratch)),
      );
      const expectedPositions: Float32Array = posScratch.slice();
      const expectedNormals: Float32Array = normScratch.slice();

      live.applyShape({
        positions: new Map([["tube", posScratch]]),
        normals: new Map([["tube", normScratch]]),
        restTransforms: {
          spine: {
            translation: { x: 0, y: 1.15, z: 0 },
            rotation: IDENTITY_ROTATION,
            scale: UNIT_SCALE,
          },
        },
        restFrames: {
          spine: { flexion: { sign: 1, neutral: 2 } },
        },
      });

      // Clobber caller scratch arrays right after applyShape.
      posScratch.fill(999);
      normScratch.fill(-999);

      // Repeated rig-only slider drags never re-instantiate contact projectors.
      for (let step: number = 0; step < 5; ++step) {
        live.applyShape({
          restTransforms: {
            spine: {
              translation: { x: 0, y: 1.15 + step * 0.01, z: 0 },
              rotation: IDENTITY_ROTATION,
              scale: UNIT_SCALE,
            },
          },
        });
      }
      assert.equal(contactBindCalls, 0);

      // Re-enter bent pose and return to neutral: restore must read copied rest bases, never 999.
      live.applyPose(bent);
      live.applyPose(neutral);
      comparePosed(live, expectedPositions);
      for (const piece of piecesOf(live)) {
        const normalAttr = piece.geometry.getAttribute("normal");
        const map: Int32Array | undefined =
          piece.geometry.userData.automovieSourceVertices;
        for (let local: number = 0; local < normalAttr.count; ++local) {
          const source: number = map?.[local] ?? local;
          assert.ok(
            Math.abs(normalAttr.getX(local) - expectedNormals[3 * source]!) < 1e-5 &&
              Math.abs(normalAttr.getY(local) - expectedNormals[3 * source + 1]!) < 1e-5 &&
              Math.abs(normalAttr.getZ(local) - expectedNormals[3 * source + 2]!) < 1e-5,
            `contact restored normal ${source} must not alias mutated caller scratch`,
          );
        }
      }
    } finally {
      live.dispose();
      template.dispose(true);
    }
  });

  test("preserves zero lazy boxing across prepareSceneModel, instantiate and prepareRenderContact (#5148)", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const geometry = model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    mesh.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };

    const typedPositions: Float32Array = Float32Array.from(mesh.positions);
    const typedNormals: Float32Array = Float32Array.from(mesh.normals!);
    const typedIndices: Uint16Array = Uint16Array.from(mesh.indices!);
    attachPreparedMeshBuffers(mesh, {
      positions: typedPositions,
      normals: typedNormals,
      indices: typedIndices,
    });

    // Replace lazy getters with counting spies to assert zero boxing during prepare + instantiate + pose.
    let boxingCalls: number = 0;
    for (const key of ["positions", "normals", "indices"] as const) {
      const desc = Object.getOwnPropertyDescriptor(mesh, key)!;
      Object.defineProperty(mesh, key, {
        enumerable: true,
        configurable: true,
        get(): unknown {
          ++boxingCalls;
          return desc.get!.call(mesh);
        },
        set: desc.set,
      });
    }

    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const live: IAutoMovieRenderModelInstance = template.instantiate();
    try {
      assert.equal(boxingCalls, 0);
      live.applyPose({
        skeleton: "tube-rig",
        root: null,
        joints: [{ bone: "spine", flexion: 90, abduction: null, twist: null }],
      });
      assert.equal(boxingCalls, 0);
    } finally {
      live.dispose();
      template.dispose(true);
    }
  });

  test("outline pass shells follow detached geometries after applyShape (#5149 + #5154)", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const geometry = model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const live: IAutoMovieRenderModelInstance = template.instantiate();
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(live.model.object);
    const edge = applyEdgeMode(scene, 0.01);
    try {
      const shells: THREE.Mesh[] = [];
      scene.traverse((obj: THREE.Object3D): void => {
        if (obj.name === EDGE_SHELL_NAME && obj instanceof THREE.Mesh)
          shells.push(obj);
      });
      const beforeGeos: THREE.BufferGeometry[] = piecesOf(live).map(
        (p: PosedSkinnedMesh): THREE.BufferGeometry => p.geometry,
      );
      assert.equal(shells.length, beforeGeos.length);
      // Each shell is a sibling of its source. Nested regions therefore
      // precede the main shell in depth-first scene traversal.
      const byGeometry: Map<THREE.BufferGeometry, THREE.Mesh> = new Map(
        shells.map((shell: THREE.Mesh) => [shell.geometry, shell] as const),
      );

      live.applyShape({
        positions: new Map([["tube", widenedPositions(mesh)]]),
      });
      assert.ok(edge.update !== undefined);
      edge.update();

      const afterGeos: THREE.BufferGeometry[] = piecesOf(live).map(
        (p: PosedSkinnedMesh): THREE.BufferGeometry => p.geometry,
      );
      afterGeos.forEach((geo: THREE.BufferGeometry, k: number): void => {
        assert.notStrictEqual(geo, beforeGeos[k]);
        assert.strictEqual(byGeometry.get(beforeGeos[k]!)!.geometry, geo);
      });
    } finally {
      edge.restore();
      live.dispose();
      template.dispose(true);
    }
  });
});
