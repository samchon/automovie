import { AutoMovieGeometryImplicitSkinning } from "@automovie/geometry";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type {
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
  IAutoMoviePose,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IAutoMovieRenderDetachedGpuBytes } from "../../scene/assembly/IAutoMovieRenderDetachedGpuBytes";
import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import type { IAutoMovieRenderShapeDiagnostics } from "../../scene/inspection/IAutoMovieRenderShapeDiagnostics";
import type { IAutoMovieRenderShapeMorphDelta } from "../../scene/skeletal/IAutoMovieRenderShapeMorphDelta";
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
import { readDrawFaults } from "../draw-faults/readDrawFaults";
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

/** The tube bent at its middle joint, which drives both of its targets. */
function tubePose(flexion: number): IAutoMoviePose {
  return {
    skeleton: "tube-rig",
    root: null,
    joints: [{ bone: "spine", flexion, abduction: null, twist: null }],
  };
}

/** The posed position of each source vertex, the same on every piece. */
function drawnBy(
  instance: IAutoMovieRenderModelInstance,
): Map<number, THREE.Vector3> {
  instance.model.object.updateMatrixWorld(true);
  const out: Map<number, THREE.Vector3> = new Map();
  for (const piece of piecesOf(instance)) {
    const sources: Int32Array | undefined =
      piece.geometry.userData.automovieSourceVertices;
    const count: number = piece.geometry.getAttribute("position").count;
    for (let local: number = 0; local < count; ++local) {
      const v: number = sources?.[local] ?? local;
      const point: THREE.Vector3 = piece.getVertexPosition(
        local,
        new THREE.Vector3(),
      );
      const known: THREE.Vector3 | undefined = out.get(v);
      if (known === undefined) out.set(v, point);
      else
        assert.ok(known.distanceTo(point) < 1e-6, `pieces part at vertex ${v}`);
    }
  }
  return out;
}

function assertSameDrawing(
  actual: ReadonlyMap<number, THREE.Vector3>,
  expected: ReadonlyMap<number, THREE.Vector3>,
): void {
  assert.equal(actual.size, expected.size);
  for (const [v, point] of expected)
    assert.ok(
      actual.get(v)!.distanceTo(point) < 1e-6,
      `vertex ${v} is ${actual.get(v)!.distanceTo(point)} m off`,
    );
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
    // The update omits normals, so the fresh preparation omits them too.
    freshGeometry.mesh.normals = null;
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

      // Omitted normals are shaded over the source topology by Three.js's own
      // computeVertexNormals, as a fresh preparation of the widened arrays
      // draws them and as the export delivers them. Every vertex (boundary
      // rings, interior rings and seam duplicates across split morph pieces)
      // matches both exactly, and interior rings stay radial.
      const oracleNormals: Float32Array = threeAreaWeightedNormalOracle(
        update,
        mesh.indices!,
      );
      const radial: number[] = radialNormals(update);
      const seenBySource: Map<number, [number, number, number]> = new Map();
      const sides: number = 16;
      const rings: number = 17;
      const freshPieces: PosedSkinnedMesh[] = piecesOf(fresh);
      piecesOf(a).forEach((piece: PosedSkinnedMesh, k: number): void => {
        const attribute:
          | THREE.BufferAttribute
          | THREE.InterleavedBufferAttribute =
          piece.geometry.getAttribute("normal");
        const drawn: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
          freshPieces[k]!.geometry.getAttribute("normal");
        const map: Int32Array | undefined =
          piece.geometry.userData.automovieSourceVertices;
        assert.equal(drawn.count, attribute.count);
        for (let local: number = 0; local < attribute.count; ++local) {
          const source: number = map?.[local] ?? local;
          const nx: number = attribute.getX(local);
          const ny: number = attribute.getY(local);
          const nz: number = attribute.getZ(local);
          const length: number = Math.hypot(nx, ny, nz);
          assert.ok(Math.abs(length - 1) < 1e-5, `normal length ${source}`);
          assert.ok(Math.abs(ny) < 1e-6, `normal y ${source}`);
          // Zero ULPs: both paths store the same binary32 result and only
          // scatter that result to the pieces. No further arithmetic occurs.
          const expected: string = `area-weighted normal oracle ${source}`;
          assert.equal(nx, oracleNormals[3 * source], expected);
          assert.equal(ny, oracleNormals[3 * source + 1], expected);
          assert.equal(nz, oracleNormals[3 * source + 2], expected);
          const prepared: string = `fresh preparation normal ${source}`;
          assert.equal(nx, drawn.getX(local), prepared);
          assert.equal(ny, drawn.getY(local), prepared);
          assert.equal(nz, drawn.getZ(local), prepared);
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
      });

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
      let initialTextures: (THREE.DataArrayTexture | undefined)[] = [];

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

  test("leaves out malformed entries and those of a skeleton-less rig, and names them", (): void => {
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
      assertNamed(a, (): void => a.applyShape({
            positions: new Map([["tube", update.slice(0, update.length - 3)]]),
          }), /components/);
      assertNamed(a, (): void => a.applyShape({
            normals: new Map([["tube", radialNormals(update)]]),
          }), /without positions/);
      assertNamed(a, (): void => a.applyShape({ positions: new Map([["missing", update]]) }), /missing part "missing"/);
      assertNamed(a, (): void => a.applyShape({
            restTransforms: { leftUpperArm: rest },
          }), /missing bone "leftUpperArm"/);
      assertNamed(a, (): void => a.applyShape({
            restFrames: {
              leftUpperArm: { abduction: { sign: 1, neutral: 10 } },
            },
          }), /restFrames.*missing bone "leftUpperArm"/);
      assertNamed(a, (): void => a.applyShape({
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
          }), /out of range/);
      assertNamed(a, (): void => a.applyShape({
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
          }), /missing morph target "nonexistent"/);
      assertNamed(a, (): void => a.applyShape({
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
          }), /expected 6/);
      // Entries left out never detached geometry; empty update is a no-op.
      const before: THREE.BufferGeometry = piecesOf(a)[0]!.geometry;
      a.applyShape({});
      assert.strictEqual(piecesOf(a)[0]!.geometry, before);
      compareRest(a, mesh.positions);
      assert.deepEqual(readDrawFaults(a.model.object), []);

      // The entries that fit are drawn beside one that does not.
      a.applyShape({ positions: new Map([["missing", update], ["tube", update]]), normals: new Map([["tube", [0, 0, 1]]]) });
      assert.deepEqual(readDrawFaults(a.model.object).map(({ about }) => about), ["positions.missing", "normals.tube"]);
      compareRest(a, update);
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
      assertNamed(rigid, (): void => rigid.applyShape({ restTransforms: { hips: rest } }), /no skeleton/);
      assertNamed(rigid, (): void => rigid.applyShape({
            restFrames: {
              leftUpperArm: { abduction: { sign: 1, neutral: 10 } },
            },
          }), /no skeleton/);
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

  test("lets a morph target move vertices that it did not move before", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const geometry = model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    const vertexCount: number = mesh.positions.length / 3;
    const lower: IAutoMovieMeshMorphTarget = mesh.targets![0]!;
    const moved: number = lower.indices![0]!;
    // A bend of the lower target over the whole tube, with normals.
    const everywhere: Float32Array = new Float32Array(3 * vertexCount);
    const turned: Float32Array = new Float32Array(3 * vertexCount);
    for (let v: number = 0; v < vertexCount; ++v) {
      everywhere[3 * v] = 0.02 + 0.001 * v;
      turned[3 * v + 1] = 0.25;
    }
    const pose: IAutoMoviePose = tubePose(45);

    /** What a model with this lower target draws at the pose, by source vertex. */
    function drawnFresh(
      change: Pick<IAutoMovieMeshMorphTarget, "indices" | "positions" | "normals">,
    ): Map<number, THREE.Vector3> {
      const fresh: IAutoMovieModel = createMorphRegionTubeModel();
      const part = fresh.parts[0]!.geometry;
      assert.equal(part.type, "mesh");
      part.mesh.targets![0] = { ...part.mesh.targets![0]!, ...change };
      const template: IAutoMovieRenderPreparedModel = prepareSceneModel(fresh);
      const instance: IAutoMovieRenderModelInstance = template.instantiate();
      try {
        instance.applyPose(pose);
        return drawnBy(instance);
      } finally {
        instance.dispose();
        template.dispose(true);
      }
    }

    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const live: IAutoMovieRenderModelInstance = template.instantiate();
    const sibling: IAutoMovieRenderModelInstance = template.instantiate();
    try {
      live.applyPose(pose);
      sibling.applyPose(pose);
      const before: Map<number, THREE.Vector3> = drawnBy(sibling);
      assert.ok(
        piecesOf(live).some(
          (piece: PosedSkinnedMesh): boolean =>
            readSparseMorphLayout(piece.geometry) === undefined,
        ),
        "one piece begins without targets",
      );

      const wide = { name: "lower", indices: null, positions: everywhere, normals: turned };
      live.applyShape({ morphDeltas: new Map([["tube", [wide]]]) });
      const expected: Map<number, THREE.Vector3> = drawnFresh(wide);
      assertSameDrawing(drawnBy(live), expected);
      // Every piece now draws the target, turned normals included.
      for (const piece of piecesOf(live)) {
        const layout: ISparseMorphLayout = readSparseMorphLayout(piece.geometry)!;
        assert.equal(layout.hasNormals, true);
        assert.equal(
          layout.targetCount,
          piece.morphTargetInfluences!.length,
        );
      }

      // A pose written after the edit drives the pieces that joined.
      live.applyPose(tubePose(0));
      live.applyPose(pose);
      assertSameDrawing(drawnBy(live), expected);

      // A vertex at rest again keeps its entry, so no texture is made anew.
      const layouts: ISparseMorphLayout[] = piecesOf(live).map(
        (piece: PosedSkinnedMesh): ISparseMorphLayout =>
          readSparseMorphLayout(piece.geometry)!,
      );
      const narrow = {
        name: "lower",
        indices: [moved],
        positions: [0.04, 0, 0],
        normals: [0, 0, 0],
      };
      live.applyShape({ morphDeltas: new Map([["tube", [narrow]]]) });
      assertSameDrawing(drawnBy(live), drawnFresh(narrow));
      live.applyShape({ morphDeltas: new Map([["tube", [wide]]]) });
      assertSameDrawing(drawnBy(live), expected);
      piecesOf(live).forEach((piece: PosedSkinnedMesh, k: number): void => {
        assert.strictEqual(readSparseMorphLayout(piece.geometry), layouts[k]);
      });

      assertSameDrawing(drawnBy(sibling), before);
    } finally {
      live.dispose();
      sibling.dispose();
      template.dispose(true);
    }
  });

  test("releases the textures of a layout that grew", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const live: IAutoMovieRenderModelInstance = template.instantiate();
    try {
      const piece: PosedSkinnedMesh = piecesOf(live).find(
        (drawn: PosedSkinnedMesh): boolean =>
          drawn.morphTargetDictionary?.lower !== undefined,
      )!;
      const shared: ISparseMorphLayout = readSparseMorphLayout(piece.geometry)!;
      const sources: Int32Array = piece.geometry.userData.automovieSourceVertices;
      const free: number[] = [...sources].filter(
        (v: number): boolean => v < 48 || v >= 64,
      );
      const released: THREE.Texture[] = [];
      for (const [i, v] of [free[0]!, free[1]!].entries()) {
        live.applyShape({
          morphDeltas: new Map([
            ["tube", [{ name: "lower", indices: [v], positions: [0.01, 0, 0] }]],
          ]),
        });
        const drawn: ISparseMorphLayout = readSparseMorphLayout(piece.geometry)!;
        assert.equal(drawn.posEntryCount, shared.posEntryCount + i + 1);
        assert.equal(released.length, 2 * i);
        for (const texture of [drawn.posOffsetTexture, drawn.posEntryTexture])
          texture.addEventListener("dispose", (): void => {
            released.push(texture);
          });
      }
      live.dispose();
      assert.equal(released.length, 4);
    } finally {
      live.dispose();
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
      if (origBind == null)
        throw new Error("expected tube part to expose CONTACT_BINDING");
      partMesh[CONTACT_BINDING] = () => {
        ++contactBindCalls;
        return origBind();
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

  test("refreshes strain projector after applyShape positions, normals, omitted normals and null-normal upgrade (#5154)", (): void => {
    const baseModel: IAutoMovieModel = createMorphRegionTubeModel();
    const baseGeo = baseModel.parts[0]!.geometry;
    assert.equal(baseGeo.type, "mesh");
    const baseMesh: IAutoMovieMesh = baseGeo.mesh;
    baseMesh.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };

    const widened: number[] = widenedPositions(baseMesh);
    const explicitNormals: number[] = radialNormals(widened);
    const bent: IAutoMoviePose = {
      skeleton: "tube-rig",
      root: null,
      joints: [{ bone: "spine", flexion: 150, abduction: null, twist: null }],
    };

    const refExplicitModel: IAutoMovieModel = createMorphRegionTubeModel();
    const refExplicitGeo = refExplicitModel.parts[0]!.geometry;
    assert.equal(refExplicitGeo.type, "mesh");
    refExplicitGeo.mesh.positions = widened.slice();
    refExplicitGeo.mesh.normals = explicitNormals.slice();
    refExplicitGeo.mesh.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };

    const refOmittedNormals: Float32Array = threeAreaWeightedNormalOracle(
      widened,
      baseMesh.indices!,
    );
    const refOmittedModel: IAutoMovieModel = createMorphRegionTubeModel();
    const refOmittedGeo = refOmittedModel.parts[0]!.geometry;
    assert.equal(refOmittedGeo.type, "mesh");
    refOmittedGeo.mesh.positions = widened.slice();
    refOmittedGeo.mesh.normals = Array.from(refOmittedNormals);
    refOmittedGeo.mesh.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };

    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(baseModel);
    const live: IAutoMovieRenderModelInstance = template.instantiate();
    const sibling: IAutoMovieRenderModelInstance = template.instantiate();
    const refExplicitTemplate: IAutoMovieRenderPreparedModel =
      prepareSceneModel(refExplicitModel);
    const refExplicit: IAutoMovieRenderModelInstance =
      refExplicitTemplate.instantiate();
    const refOmittedTemplate: IAutoMovieRenderPreparedModel =
      prepareSceneModel(refOmittedModel);
    const refOmitted: IAutoMovieRenderModelInstance =
      refOmittedTemplate.instantiate();

    const noNormModel: IAutoMovieModel = createMorphRegionTubeModel();
    const noNormGeo = noNormModel.parts[0]!.geometry;
    assert.equal(noNormGeo.type, "mesh");
    noNormGeo.mesh.normals = null;
    noNormGeo.mesh.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };
    const noNormTemplate: IAutoMovieRenderPreparedModel =
      prepareSceneModel(noNormModel);
    const noNormLive: IAutoMovieRenderModelInstance = noNormTemplate.instantiate();

    function assertBentMatches(
      actual: IAutoMovieRenderModelInstance,
      expected: IAutoMovieRenderModelInstance,
      label: string,
    ): void {
      actual.model.object.updateMatrixWorld(true);
      expected.model.object.updateMatrixWorld(true);
      const pa: THREE.Vector3 = new THREE.Vector3();
      const pe: THREE.Vector3 = new THREE.Vector3();
      const actualPieces: PosedSkinnedMesh[] = piecesOf(actual);
      const expectedPieces: PosedSkinnedMesh[] = piecesOf(expected);
      assert.equal(actualPieces.length, expectedPieces.length);
      for (let k: number = 0; k < actualPieces.length; ++k) {
        const aPiece: PosedSkinnedMesh = actualPieces[k]!;
        const ePiece: PosedSkinnedMesh = expectedPieces[k]!;
        const aNorm = aPiece.geometry.getAttribute("normal");
        const eNorm = ePiece.geometry.getAttribute("normal");
        assert.ok(aNorm !== undefined && eNorm !== undefined);
        const count: number = aPiece.geometry.getAttribute("position").count;
        for (let local: number = 0; local < count; ++local) {
          aPiece.getVertexPosition(local, pa);
          ePiece.getVertexPosition(local, pe);
          assert.ok(
            pa.distanceTo(pe) <= 1e-6,
            `${label} position piece ${k} vertex ${local}: ${pa.distanceTo(pe)}`,
          );
          assert.ok(
            Math.abs(aNorm.getX(local) - eNorm.getX(local)) <= 1e-5 &&
              Math.abs(aNorm.getY(local) - eNorm.getY(local)) <= 1e-5 &&
              Math.abs(aNorm.getZ(local) - eNorm.getZ(local)) <= 1e-5,
            `${label} normal piece ${k} vertex ${local}`,
          );
        }
      }
    }

    try {
      // 1. Explicit positions + normals on strained mesh.
      live.applyShape({
        positions: new Map([["tube", widened]]),
        normals: new Map([["tube", explicitNormals]]),
      });
      live.applyPose(bent);
      refExplicit.applyPose(bent);
      assertBentMatches(live, refExplicit, "explicit-normals");

      // Sibling keeps the untouched template rest shape.
      compareRest(sibling, baseMesh.positions);

      // 2. Omitted normals recomputed area-weighted on strained mesh.
      live.applyShape({ positions: new Map([["tube", widened]]) });
      live.applyPose(bent);
      refOmitted.applyPose(bent);
      assertBentMatches(live, refOmitted, "omitted-normals");

      // 3. Strain mesh starting with `normals: null` upgrades cleanly on applyShape.
      noNormLive.applyShape({ positions: new Map([["tube", widened]]) });
      noNormLive.applyPose(bent);
      assertBentMatches(noNormLive, refOmitted, "null-normal-upgrade");
    } finally {
      live.dispose();
      sibling.dispose();
      refExplicit.dispose();
      refOmitted.dispose();
      noNormLive.dispose();
      template.dispose(true);
      refExplicitTemplate.dispose(true);
      refOmittedTemplate.dispose(true);
      noNormTemplate.dispose(true);
    }
  });

  test("refreshes strain projector on morphDeltas with RGBA16F normal parity, sparse zeroing and scratch isolation (#5154)", (): void => {
    function buildStrainedWithNormalTarget(
      posScale: number,
      normScale: number,
      subsetOnly: boolean,
    ): IAutoMovieModel {
      const model: IAutoMovieModel = createMorphRegionTubeModel();
      const geo = model.parts[0]!.geometry;
      assert.equal(geo.type, "mesh");
      const mesh: IAutoMovieMesh = geo.mesh;
      mesh.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };
      const ring8: number[] = Array.from(
        { length: 16 },
        (_: unknown, i: number): number => 16 * 8 + i,
      );
      const pos: number[] = ring8.flatMap((_: number, i: number): number[] =>
        subsetOnly && i >= 8 ? [0, 0, 0] : [0.02 * posScale, 0, 0],
      );
      const norm: number[] = ring8.flatMap((): number[] => [
        0.15 * normScale,
        0.05 * normScale,
        0,
      ]);
      mesh.targets!.push({
        name: "cheekPuff",
        indices: ring8,
        positions: pos,
        normals: norm,
      });
      return model;
    }

    const baseModel: IAutoMovieModel = buildStrainedWithNormalTarget(1, 1, false);
    const refScaledModel: IAutoMovieModel = buildStrainedWithNormalTarget(
      1.75,
      1.5,
      false,
    );
    const refSubsetModel: IAutoMovieModel = buildStrainedWithNormalTarget(
      0.5,
      1.5,
      true,
    );

    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(baseModel);
    const live: IAutoMovieRenderModelInstance = template.instantiate();
    const refScaledTemplate: IAutoMovieRenderPreparedModel =
      prepareSceneModel(refScaledModel);
    const refScaled: IAutoMovieRenderModelInstance =
      refScaledTemplate.instantiate();
    const refSubsetTemplate: IAutoMovieRenderPreparedModel =
      prepareSceneModel(refSubsetModel);
    const refSubset: IAutoMovieRenderModelInstance =
      refSubsetTemplate.instantiate();

    const neutral: IAutoMoviePose = {
      skeleton: "tube-rig",
      root: null,
      joints: [],
    };
    const bent: IAutoMoviePose = {
      ...neutral,
      joints: [{ bone: "spine", flexion: 150, abduction: null, twist: null }],
    };

    function setCheekWeight(
      instance: IAutoMovieRenderModelInstance,
      weight: number,
    ): void {
      for (const piece of piecesOf(instance)) {
        const idx: number | undefined =
          piece.morphTargetDictionary?.["cheekPuff"];
        if (idx !== undefined && piece.morphTargetInfluences !== undefined)
          piece.morphTargetInfluences[idx] = weight;
      }
    }

    try {
      const ring8: number[] = Array.from(
        { length: 16 },
        (_: unknown, i: number): number => 16 * 8 + i,
      );
      const posScratch: Float32Array = new Float32Array(ring8.length * 3);
      const normScratch: Float32Array = new Float32Array(ring8.length * 3);
      for (let i: number = 0; i < ring8.length; ++i) {
        posScratch[3 * i] = 0.02 * 1.75;
        normScratch[3 * i] = 0.15 * 1.5;
        normScratch[3 * i + 1] = 0.05 * 1.5;
      }

      // Morph-deltas-only update at neutral leaves position attribute version untouched.
      const beforeVersions: number[] = piecesOf(live).map(
        (piece: PosedSkinnedMesh): number =>
          (piece.geometry.getAttribute("position") as THREE.BufferAttribute)
            .version,
      );
      live.applyShape({
        morphDeltas: new Map([
          [
            "tube",
            [
              {
                name: "cheekPuff",
                indices: ring8,
                positions: posScratch,
                normals: normScratch,
              },
            ],
          ],
        ]),
      });
      // Immediately clobber caller delta buffers to prove copy-on-write isolation.
      posScratch.fill(999);
      normScratch.fill(-999);

      live.applyPose(neutral);
      piecesOf(live).forEach((piece: PosedSkinnedMesh, k: number): void => {
        const attr: THREE.BufferAttribute = piece.geometry.getAttribute(
          "position",
        ) as THREE.BufferAttribute;
        assert.equal(attr.version, beforeVersions[k]);
      });

      setCheekWeight(live, 0.8);
      setCheekWeight(refScaled, 0.8);
      live.applyPose(bent);
      refScaled.applyPose(bent);

      live.model.object.updateMatrixWorld(true);
      refScaled.model.object.updateMatrixWorld(true);
      const pl: THREE.Vector3 = new THREE.Vector3();
      const pr: THREE.Vector3 = new THREE.Vector3();
      const livePieces: PosedSkinnedMesh[] = piecesOf(live);
      const scaledPieces: PosedSkinnedMesh[] = piecesOf(refScaled);
      for (let k: number = 0; k < livePieces.length; ++k) {
        const lp: PosedSkinnedMesh = livePieces[k]!;
        const rp: PosedSkinnedMesh = scaledPieces[k]!;
        const lNorm = lp.geometry.getAttribute("normal");
        const rNorm = rp.geometry.getAttribute("normal");
        for (
          let local: number = 0;
          local < lp.geometry.getAttribute("position").count;
          ++local
        ) {
          lp.getVertexPosition(local, pl);
          rp.getVertexPosition(local, pr);
          assert.ok(pl.distanceTo(pr) <= 1e-6, `scaled morph pos ${k}:${local}`);
          assert.ok(
            Math.abs(lNorm.getX(local) - rNorm.getX(local)) <= 1e-5 &&
              Math.abs(lNorm.getY(local) - rNorm.getY(local)) <= 1e-5 &&
              Math.abs(lNorm.getZ(local) - rNorm.getZ(local)) <= 1e-5,
            `scaled morph RGBA16F normal ${k}:${local}`,
          );
        }
      }

      // Shortened sparse subset with `normals: null` zeroes omitted positions
      // while preserving existing normal deltas without any length mismatch.
      const halfRing: number[] = ring8.slice(0, 8);
      const halfPos: Float32Array = new Float32Array(halfRing.length * 3);
      for (let i: number = 0; i < halfRing.length; ++i)
        halfPos[3 * i] = 0.02 * 0.5;
      live.applyShape({
        morphDeltas: new Map([
          [
            "tube",
            [
              {
                name: "cheekPuff",
                indices: halfRing,
                positions: halfPos,
                normals: null,
              },
            ],
          ],
        ]),
      });
      setCheekWeight(refSubset, 0.8);
      live.applyPose(bent);
      refSubset.applyPose(bent);

      live.model.object.updateMatrixWorld(true);
      refSubset.model.object.updateMatrixWorld(true);
      const liveBySource: Map<
        number,
        { pos: THREE.Vector3; nx: number; ny: number; nz: number }
      > = new Map();
      const refBySource: Map<
        number,
        { pos: THREE.Vector3; nx: number; ny: number; nz: number }
      > = new Map();
      for (const lp of livePieces) {
        const lNorm = lp.geometry.getAttribute("normal");
        const map: Int32Array | undefined =
          lp.geometry.userData.automovieSourceVertices;
        for (
          let local: number = 0;
          local < lp.geometry.getAttribute("position").count;
          ++local
        ) {
          lp.getVertexPosition(local, pl);
          liveBySource.set(map?.[local] ?? local, {
            pos: pl.clone(),
            nx: lNorm.getX(local),
            ny: lNorm.getY(local),
            nz: lNorm.getZ(local),
          });
        }
      }
      for (const rp of piecesOf(refSubset)) {
        const rNorm = rp.geometry.getAttribute("normal");
        const map: Int32Array | undefined =
          rp.geometry.userData.automovieSourceVertices;
        for (
          let local: number = 0;
          local < rp.geometry.getAttribute("position").count;
          ++local
        ) {
          rp.getVertexPosition(local, pr);
          refBySource.set(map?.[local] ?? local, {
            pos: pr.clone(),
            nx: rNorm.getX(local),
            ny: rNorm.getY(local),
            nz: rNorm.getZ(local),
          });
        }
      }
      assert.equal(liveBySource.size, refBySource.size);
      for (const [v, actual] of liveBySource) {
        const expected = refBySource.get(v)!;
        assert.ok(
          actual.pos.distanceTo(expected.pos) <= 1e-6,
          `subset morph pos vertex ${v}`,
        );
        assert.ok(
          Math.abs(actual.nx - expected.nx) <= 1e-5 &&
            Math.abs(actual.ny - expected.ny) <= 1e-5 &&
            Math.abs(actual.nz - expected.nz) <= 1e-5,
          `subset morph preserved normal vertex ${v}`,
        );
      }
    } finally {
      live.dispose();
      refScaled.dispose();
      refSubset.dispose();
      template.dispose(true);
      refScaledTemplate.dispose(true);
      refSubsetTemplate.dispose(true);
    }
  });

  test("rebinds pose topology and refreshes all contact/strain parts on restTransforms translation and rotation (#5154)", (): void => {
    const halfAngle: number = (20 * Math.PI) / 360;
    const rotatedRest: IAutoMovieTransform = {
      translation: { x: 0.03, y: 1.22, z: -0.02 },
      rotation: { x: 0, y: 0, z: Math.sin(halfAngle), w: Math.cos(halfAngle) },
      scale: UNIT_SCALE,
    };

    function buildTwoPartStrainedModel(
      spineRest?: IAutoMovieTransform,
    ): IAutoMovieModel {
      const primary: IAutoMovieModel = createMorphRegionTubeModel();
      const secondary: IAutoMovieModel = createSkinnedTubeModel();
      assert.equal(primary.parts[0]!.geometry.type, "mesh");
      assert.equal(secondary.parts[0]!.geometry.type, "mesh");
      primary.parts[0]!.geometry.mesh.skin!.strain = {
        maximum: 2,
        radii: [0.2, 0.2],
      };
      secondary.parts[0]!.geometry.mesh.skin!.strain = {
        maximum: 2,
        radii: [0.2, 0.2],
      };
      if (spineRest !== undefined) primary.skeleton!.bones[1]!.rest = spineRest;
      return {
        ...primary,
        parts: [
          primary.parts[0]!,
          {
            ...secondary.parts[0]!,
            id: "sibling-strain",
            name: "sibling-strain",
          },
        ],
      };
    }

    const baseModel: IAutoMovieModel = buildTwoPartStrainedModel();
    const refModel: IAutoMovieModel = buildTwoPartStrainedModel(rotatedRest);
    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(baseModel);
    const live: IAutoMovieRenderModelInstance = template.instantiate();
    const refTemplate: IAutoMovieRenderPreparedModel =
      prepareSceneModel(refModel);
    const reference: IAutoMovieRenderModelInstance = refTemplate.instantiate();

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
      // Pass a mutable caller scratch transform and clobber it immediately after applyShape.
      const scratchRest: IAutoMovieTransform = {
        translation: { ...rotatedRest.translation },
        rotation: { ...rotatedRest.rotation },
        scale: { ...rotatedRest.scale },
      };
      live.applyShape({ restTransforms: { spine: scratchRest } });
      (scratchRest.translation as { x: number; y: number; z: number }).y = 999;
      (scratchRest.rotation as { x: number; y: number; z: number; w: number }).w = 0;

      // Neutral pose must inject zero phantom strain shifts on both parts.
      const neutralMoved: number[] = [];
      live.applyPose(
        neutral,
        (_ms: number, _regions: number, vertices: number): void => {
          neutralMoved.push(vertices);
        },
      );
      assert.deepEqual(neutralMoved, [0, 0]);
      reference.applyPose(neutral);

      const liveSpine: THREE.Object3D = live.model.bones.get("spine")!;
      const refSpine: THREE.Object3D = reference.model.bones.get("spine")!;
      assert.ok(liveSpine.quaternion.angleTo(refSpine.quaternion) <= 1e-6);

      // Bent pose must match a freshly prepared model with the moved+rotated
      // spine rest on BOTH `tube` and the unedited `sibling-strain` part.
      live.applyPose(bent);
      reference.applyPose(bent);
      live.model.object.updateMatrixWorld(true);
      reference.model.object.updateMatrixWorld(true);

      const pa: THREE.Vector3 = new THREE.Vector3();
      const pr: THREE.Vector3 = new THREE.Vector3();
      for (const partId of ["tube", "sibling-strain"] as const) {
        const aPart: PosedSkinnedMesh = live.model.parts.get(
          partId,
        ) as PosedSkinnedMesh;
        const rPart: PosedSkinnedMesh = reference.model.parts.get(
          partId,
        ) as PosedSkinnedMesh;
        const aPieces: PosedSkinnedMesh[] = [
          aPart,
          ...aPart.children.filter(isMorphRegionMesh),
        ];
        const rPieces: PosedSkinnedMesh[] = [
          rPart,
          ...rPart.children.filter(isMorphRegionMesh),
        ];
        assert.equal(aPieces.length, rPieces.length);
        for (let k: number = 0; k < aPieces.length; ++k) {
          const ap: PosedSkinnedMesh = aPieces[k]!;
          const rp: PosedSkinnedMesh = rPieces[k]!;
          const aNorm = ap.geometry.getAttribute("normal");
          const rNorm = rp.geometry.getAttribute("normal");
          for (
            let local: number = 0;
            local < ap.geometry.getAttribute("position").count;
            ++local
          ) {
            ap.getVertexPosition(local, pa);
            rp.getVertexPosition(local, pr);
            assert.ok(
              pa.distanceTo(pr) <= 1e-6,
              `${partId} bent pos ${k}:${local}: ${pa.distanceTo(pr)}`,
            );
            assert.ok(
              Math.abs(aNorm.getX(local) - rNorm.getX(local)) <= 1e-5 &&
                Math.abs(aNorm.getY(local) - rNorm.getY(local)) <= 1e-5 &&
                Math.abs(aNorm.getZ(local) - rNorm.getZ(local)) <= 1e-5,
              `${partId} bent normal ${k}:${local}`,
            );
          }
        }
      }
    } finally {
      live.dispose();
      reference.dispose();
      template.dispose(true);
      refTemplate.dispose(true);
    }
  });

  test("preserves zero lazy boxing and stable GPU resources across repeated applyShape + applyPose drags (#5148 + #5154)", (): void => {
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
    const bent: IAutoMoviePose = {
      skeleton: "tube-rig",
      root: null,
      joints: [{ bone: "spine", flexion: 120, abduction: null, twist: null }],
    };

    try {
      const posBuf: Float32Array = typedPositions.slice();
      const lowerIndices: ArrayLike<number> = mesh.targets![0]!.indices!;
      const lowerBase: Float32Array = Float32Array.from(
        mesh.targets![0]!.positions,
      );
      const lowerBuf: Float32Array = lowerBase.slice();

      live.applyShape({
        positions: new Map([["tube", posBuf]]),
        morphDeltas: new Map([
          [
            "tube",
            [{ name: "lower", indices: lowerIndices, positions: lowerBuf, normals: null }],
          ],
        ]),
        restTransforms: {
          spine: {
            translation: { x: 0, y: 1.05, z: 0 },
            rotation: IDENTITY_ROTATION,
            scale: UNIT_SCALE,
          },
        },
      });
      live.applyPose(bent);
      const detachedGeos: THREE.BufferGeometry[] = piecesOf(live).map(
        (p: PosedSkinnedMesh): THREE.BufferGeometry => p.geometry,
      );
      const detachedLayouts: (ISparseMorphLayout | undefined)[] = piecesOf(
        live,
      ).map((p: PosedSkinnedMesh): ISparseMorphLayout | undefined =>
        readSparseMorphLayout(p.geometry),
      );

      for (let step: number = 1; step <= 40; ++step) {
        const s: number = 1 + 0.005 * step;
        for (let i: number = 0; i < typedPositions.length; i += 3) {
          posBuf[i] = typedPositions[i]! * s;
          posBuf[i + 1] = typedPositions[i + 1]!;
          posBuf[i + 2] = typedPositions[i + 2]! * s;
        }
        for (let i: number = 0; i < lowerBase.length; ++i)
          lowerBuf[i] = lowerBase[i]! * s;
        live.applyShape({
          positions: new Map([["tube", posBuf]]),
          morphDeltas: new Map([
            [
              "tube",
              [
                {
                  name: "lower",
                  indices: lowerIndices,
                  positions: lowerBuf,
                  normals: null,
                },
              ],
            ],
          ]),
          restTransforms: {
            spine: {
              translation: { x: 0, y: 1 + 0.002 * step, z: 0 },
              rotation: IDENTITY_ROTATION,
              scale: UNIT_SCALE,
            },
          },
        });
        live.applyPose(bent);
        piecesOf(live).forEach((p: PosedSkinnedMesh, k: number): void => {
          assert.strictEqual(p.geometry, detachedGeos[k]);
          assert.strictEqual(readSparseMorphLayout(p.geometry), detachedLayouts[k]);
        });
      }
      assert.equal(boxingCalls, 0);
    } finally {
      live.dispose();
      template.dispose(true);
    }
  });

  test("preserves CPU/GPU strain normal support when initial template normal underflows RGBA16F (#5154)", (): void => {
    function buildSubnormalTargetModel(initialNormX: number): IAutoMovieModel {
      const model: IAutoMovieModel = createMorphRegionTubeModel();
      const geo = model.parts[0]!.geometry;
      assert.equal(geo.type, "mesh");
      const mesh: IAutoMovieMesh = geo.mesh;
      mesh.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };
      const ring8: number[] = Array.from(
        { length: 16 },
        (_: unknown, i: number): number => 16 * 8 + i,
      );
      // Vertex ring8[0] has zero position delta and a normal delta below
      // binary16 subnormal floor (`1e-10`), which still gets a GPU CSR slot
      // in `buildSparseMorphLayout` and `normBits` in `buildPartMorphSupport`.
      const positions: number[] = ring8.flatMap((): number[] => [0, 0, 0]);
      const normals: number[] = ring8.flatMap(
        (_: number, i: number): number[] =>
          i === 0 ? [initialNormX, 0, 0] : [0, 0, 0],
      );
      mesh.targets!.push({
        name: "subnormalNormalPin",
        indices: ring8,
        positions,
        normals,
      });
      return model;
    }

    const baseModel: IAutoMovieModel = buildSubnormalTargetModel(1e-10);
    const refModel: IAutoMovieModel = buildSubnormalTargetModel(0.1);
    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(baseModel);
    const live: IAutoMovieRenderModelInstance = template.instantiate();
    const refTemplate: IAutoMovieRenderPreparedModel =
      prepareSceneModel(refModel);
    const reference: IAutoMovieRenderModelInstance = refTemplate.instantiate();

    const bent: IAutoMoviePose = {
      skeleton: "tube-rig",
      root: null,
      joints: [{ bone: "spine", flexion: 150, abduction: null, twist: null }],
    };

    try {
      const pinVertex: number = 16 * 8;
      live.applyShape({
        morphDeltas: new Map([
          [
            "tube",
            [
              {
                name: "subnormalNormalPin",
                indices: [pinVertex],
                positions: new Float32Array([0, 0, 0]),
                normals: new Float32Array([0.1, 0, 0]),
              },
            ],
          ],
        ]),
      });

      for (const instance of [live, reference]) {
        for (const piece of piecesOf(instance)) {
          const idx: number | undefined =
            piece.morphTargetDictionary?.["subnormalNormalPin"];
          if (idx !== undefined && piece.morphTargetInfluences !== undefined)
            piece.morphTargetInfluences[idx] = 1;
        }
      }

      live.applyPose(bent);
      reference.applyPose(bent);

      const liveBySource: Map<number, [number, number, number]> = new Map();
      const refBySource: Map<number, [number, number, number]> = new Map();
      for (const piece of piecesOf(live)) {
        const attr = piece.geometry.getAttribute("normal");
        const map: Int32Array | undefined =
          piece.geometry.userData.automovieSourceVertices;
        for (let local: number = 0; local < attr.count; ++local)
          liveBySource.set(map?.[local] ?? local, [
            attr.getX(local),
            attr.getY(local),
            attr.getZ(local),
          ]);
      }
      for (const piece of piecesOf(reference)) {
        const attr = piece.geometry.getAttribute("normal");
        const map: Int32Array | undefined =
          piece.geometry.userData.automovieSourceVertices;
        for (let local: number = 0; local < attr.count; ++local)
          refBySource.set(map?.[local] ?? local, [
            attr.getX(local),
            attr.getY(local),
            attr.getZ(local),
          ]);
      }

      const actualPin: [number, number, number] = liveBySource.get(pinVertex)!;
      const expectedPin: [number, number, number] = refBySource.get(pinVertex)!;
      assert.ok(
        Math.abs(actualPin[0] - expectedPin[0]) <= 1e-5 &&
          Math.abs(actualPin[1] - expectedPin[1]) <= 1e-5 &&
          Math.abs(actualPin[2] - expectedPin[2]) <= 1e-5,
        `subnormal-promoted normal mismatch at vertex ${pinVertex}: actual=${actualPin.join(",")} expected=${expectedPin.join(",")}`,
      );
    } finally {
      live.dispose();
      reference.dispose();
      template.dispose(true);
      refTemplate.dispose(true);
    }
  });

  test("accounts detachedGpuBytes and emits deterministic applyShape diagnostics across detach, steady-state, morph, rig and empty calls", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const geometry: IAutoMovieModel["parts"][number]["geometry"] =
      model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const live: IAutoMovieRenderModelInstance = template.instantiate();
    const sibling: IAutoMovieRenderModelInstance = template.instantiate();

    try {
      const freshLive: IAutoMovieRenderDetachedGpuBytes | undefined =
        live.detachedGpuBytes;
      const freshSibling: IAutoMovieRenderDetachedGpuBytes | undefined =
        sibling.detachedGpuBytes;
      assert.ok(freshLive !== undefined && freshSibling !== undefined);
      assert.equal(freshLive.totalBytes, 0);
      assert.equal(freshLive.detachedGeometryCount, 0);
      assert.equal(freshLive.detachedMorphLayoutCount, 0);
      assert.equal(freshSibling.totalBytes, 0);

      const pieces: PosedSkinnedMesh[] = piecesOf(live);
      let totalDrawnVertices: number = 0;
      for (const piece of pieces)
        totalDrawnVertices += piece.geometry.getAttribute("position").count;
      const expectedRestUploadBytes: number = totalDrawnVertices * 3 * 4 * 2;

      // 1. Empty update emits all-zero diagnostics and detaches nothing.
      const events: IAutoMovieRenderShapeDiagnostics[] = [];
      live.applyShape({
        onDiagnostics: (d: IAutoMovieRenderShapeDiagnostics): void => {
          events.push(d);
        },
      });
      assert.equal(events.length, 1);
      const emptyDiag: IAutoMovieRenderShapeDiagnostics = events[0]!;
      assert.equal(emptyDiag.restPiecesWritten, 0);
      assert.equal(emptyDiag.geometriesDetached, 0);
      assert.equal(emptyDiag.restVerticesScattered, 0);
      assert.equal(emptyDiag.restUploadBytes, 0);
      assert.equal(emptyDiag.normalRecomputeParts, 0);
      assert.equal(emptyDiag.morphLayoutsDetached, 0);
      assert.equal(emptyDiag.morphTargetsWritten, 0);
      assert.equal(emptyDiag.morphPosEntriesWritten, 0);
      assert.equal(emptyDiag.morphNormEntriesWritten, 0);
      assert.equal(emptyDiag.morphUploadBytes, 0);
      assert.equal(emptyDiag.restBonesUpdated, 0);
      assert.equal(emptyDiag.skeletonsRebound, 0);
      assert.equal(emptyDiag.poseWriterRebound, false);
      assert.equal(emptyDiag.detachedGpuBytes.totalBytes, 0);

      // 2. First rest write detaches all pieces and recomputes normals when omitted.
      const widened: number[] = widenedPositions(mesh);
      live.applyShape({
        positions: new Map([["tube", widened]]),
        onDiagnostics: (d: IAutoMovieRenderShapeDiagnostics): void => {
          events.push(d);
        },
      });
      const firstRest: IAutoMovieRenderShapeDiagnostics = events[1]!;
      assert.equal(firstRest.restPiecesWritten, pieces.length);
      assert.equal(firstRest.geometriesDetached, pieces.length);
      assert.equal(firstRest.restVerticesScattered, totalDrawnVertices);
      assert.equal(firstRest.restUploadBytes, expectedRestUploadBytes);
      assert.equal(firstRest.normalRecomputeParts, 1);
      assert.equal(firstRest.morphLayoutsDetached, 0);
      assert.equal(firstRest.morphUploadBytes, 0);
      assert.equal(
        firstRest.detachedGpuBytes.geometryBytes,
        expectedRestUploadBytes,
      );
      assert.equal(firstRest.detachedGpuBytes.morphEntryBytes, 0);
      assert.equal(
        firstRest.detachedGpuBytes.detachedGeometryCount,
        pieces.length,
      );
      assert.equal(firstRest.detachedGpuBytes.detachedMorphLayoutCount, 0);
      assert.equal(sibling.detachedGpuBytes!.totalBytes, 0);

      // 3. Steady-state rest write with identical positions + new explicit normals skips redundant position upload.
      live.applyShape({
        positions: new Map([["tube", widened]]),
        normals: new Map([["tube", radialNormals(widened)]]),
        onDiagnostics: (d: IAutoMovieRenderShapeDiagnostics): void => {
          events.push(d);
        },
      });
      const steadyRest: IAutoMovieRenderShapeDiagnostics = events[2]!;
      assert.equal(steadyRest.geometriesDetached, 0);
      assert.equal(steadyRest.normalRecomputeParts, 0);
      assert.equal(steadyRest.restPiecesWritten, pieces.length);
      assert.equal(steadyRest.restUploadBytes, expectedRestUploadBytes / 2);
      assert.equal(
        steadyRest.detachedGpuBytes.totalBytes,
        expectedRestUploadBytes,
      );

      // 4. First morphDeltas write detaches CSR entry textures once while geometries stay reused.
      const morphUpdates: IAutoMovieRenderShapeMorphDelta[] = mesh.targets!.map(
        (target: NonNullable<IAutoMovieMesh["targets"]>[number]): IAutoMovieRenderShapeMorphDelta => ({
          name: target.name,
          indices: target.indices ?? null,
          positions: Float32Array.from(target.positions),
          normals: null,
        }),
      );
      live.applyShape({
        morphDeltas: new Map([["tube", morphUpdates]]),
        onDiagnostics: (d: IAutoMovieRenderShapeDiagnostics): void => {
          events.push(d);
        },
      });
      const firstMorph: IAutoMovieRenderShapeDiagnostics = events[3]!;
      let expectedMorphEntryBytes: number = 0;
      let expectedMorphedPieces: number = 0;
      for (const piece of piecesOf(live)) {
        const layout: ISparseMorphLayout | undefined = readSparseMorphLayout(
          piece.geometry,
        );
        if (layout === undefined) continue;
        expectedMorphedPieces += 1;
        expectedMorphEntryBytes +=
          layout.posEntries.byteLength +
          (layout.normEntries === null ? 0 : layout.normEntries.byteLength);
      }
      assert.equal(firstMorph.geometriesDetached, 0);
      assert.equal(firstMorph.morphLayoutsDetached, expectedMorphedPieces);
      assert.ok(firstMorph.morphTargetsWritten > 0);
      assert.ok(firstMorph.morphPosEntriesWritten > 0);
      assert.equal(firstMorph.morphNormEntriesWritten, 0);
      assert.ok(firstMorph.morphUploadBytes > 0);
      assert.equal(
        firstMorph.detachedGpuBytes.morphEntryBytes,
        expectedMorphEntryBytes,
      );
      assert.equal(
        firstMorph.detachedGpuBytes.detachedMorphLayoutCount,
        expectedMorphedPieces,
      );
      assert.equal(
        firstMorph.detachedGpuBytes.totalBytes,
        expectedRestUploadBytes + expectedMorphEntryBytes,
      );

      // 5. Steady-state unchanged morph + changed rig update skips redundant morph upload and reports exact rig counters.
      live.applyShape({
        morphDeltas: new Map([["tube", morphUpdates]]),
        restTransforms: {
          spine: {
            translation: { x: 0, y: 1.05, z: 0 },
            rotation: IDENTITY_ROTATION,
            scale: UNIT_SCALE,
          },
        },
        onDiagnostics: (d: IAutoMovieRenderShapeDiagnostics): void => {
          events.push(d);
        },
      });
      const steadyMorphRig: IAutoMovieRenderShapeDiagnostics = events[4]!;
      assert.equal(steadyMorphRig.geometriesDetached, 0);
      assert.equal(steadyMorphRig.morphLayoutsDetached, 0);
      assert.equal(steadyMorphRig.morphTargetsWritten, 0);
      assert.equal(steadyMorphRig.morphUploadBytes, 0);
      assert.equal(steadyMorphRig.restPiecesWritten, 0);
      assert.equal(steadyMorphRig.restBonesUpdated, 1);
      assert.equal(steadyMorphRig.skeletonsRebound, 1);
      assert.equal(steadyMorphRig.poseWriterRebound, true);
      assert.equal(
        steadyMorphRig.detachedGpuBytes.totalBytes,
        expectedRestUploadBytes + expectedMorphEntryBytes,
      );
      assert.equal(sibling.detachedGpuBytes!.totalBytes, 0);

      live.dispose();
      assert.throws((): IAutoMovieRenderDetachedGpuBytes | undefined => live.detachedGpuBytes, /disposed/);
    } finally {
      live.dispose();
      sibling.dispose();
      template.dispose(true);
    }
  });

  test("skips unchanged piece uploads, emits safe post-upload VBO and single-row texture updateRanges, and skips no-op rig rebinds", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const geometry: IAutoMovieModel["parts"][number]["geometry"] =
      model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const live: IAutoMovieRenderModelInstance = template.instantiate();

    try {
      const posBuf: Float32Array = Float32Array.from(widenedPositions(mesh));
      const normBuf: Float32Array = Float32Array.from(
        radialNormals(Array.from(posBuf)),
      );
      const morphBufs: Float32Array[] = mesh.targets!.map(
        (t: NonNullable<IAutoMovieMesh["targets"]>[number]): Float32Array =>
          Float32Array.from(t.positions),
      );
      const morphUpdates: IAutoMovieRenderShapeMorphDelta[] = mesh.targets!.map(
        (
          t: NonNullable<IAutoMovieMesh["targets"]>[number],
          idx: number,
        ): IAutoMovieRenderShapeMorphDelta => ({
          name: t.name,
          indices: t.indices ?? null,
          positions: morphBufs[idx]!,
          normals: null,
        }),
      );
      const spineRest: IAutoMovieTransform = {
        translation: { x: 0, y: 1.08, z: 0 },
        rotation: IDENTITY_ROTATION,
        scale: UNIT_SCALE,
      };
      const mutableFrames: {
        spine: { flexion: { sign: 1 | -1; neutral: number } };
      } = {
        spine: { flexion: { sign: 1, neutral: 12 } },
      };

      // 1. Initial detach keeps updateRanges empty for full GPU buffer/storage initialization.
      live.applyShape({
        positions: new Map([["tube", posBuf]]),
        normals: new Map([["tube", normBuf]]),
        morphDeltas: new Map([["tube", morphUpdates]]),
        restTransforms: { spine: spineRest },
        restFrames: mutableFrames,
      });
      const pieces: PosedSkinnedMesh[] = piecesOf(live);
      const versionsAfterFirst: (number | undefined)[] = pieces.map(
        (p: PosedSkinnedMesh): number | undefined => {
          const posAttr: THREE.BufferAttribute = p.geometry.getAttribute(
            "position",
          ) as THREE.BufferAttribute;
          const normAttr: THREE.BufferAttribute = p.geometry.getAttribute(
            "normal",
          ) as THREE.BufferAttribute;
          assert.equal(posAttr.updateRanges.length, 0);
          assert.equal(normAttr.updateRanges.length, 0);
          const layout: ISparseMorphLayout | undefined = readSparseMorphLayout(
            p.geometry,
          );
          if (layout !== undefined)
            assert.equal(layout.posEntryTexture.updateRanges.length, 0);
          return layout?.version;
        },
      );

      // 2. Identical repeat performs zero VBO upload, zero morph upload, zero layout version bump, and zero rig rebind.
      let repeatDiag: IAutoMovieRenderShapeDiagnostics | undefined;
      live.applyShape({
        positions: new Map([["tube", posBuf]]),
        normals: new Map([["tube", normBuf]]),
        morphDeltas: new Map([["tube", morphUpdates]]),
        restTransforms: { spine: spineRest },
        restFrames: mutableFrames,
        onDiagnostics: (d: IAutoMovieRenderShapeDiagnostics): void => {
          repeatDiag = d;
        },
      });
      assert.ok(repeatDiag !== undefined);
      assert.equal(repeatDiag.restPiecesWritten, 0);
      assert.equal(repeatDiag.restUploadBytes, 0);
      assert.equal(repeatDiag.morphTargetsWritten, 0);
      assert.equal(repeatDiag.morphUploadBytes, 0);
      assert.equal(repeatDiag.restBonesUpdated, 0);
      assert.equal(repeatDiag.skeletonsRebound, 0);
      assert.equal(repeatDiag.poseWriterRebound, false);
      pieces.forEach((p: PosedSkinnedMesh, idx: number): void => {
        assert.equal(
          readSparseMorphLayout(p.geometry)?.version,
          versionsAfterFirst[idx],
        );
      });

      // 3. Simulate completed WebGL initial uploads (onUploadCallback), then queue two distinct sparse edits.
      let totalPosBytes: number = 0;
      for (const p of pieces) {
        const posAttr: THREE.BufferAttribute = p.geometry.getAttribute(
          "position",
        ) as THREE.BufferAttribute;
        const normAttr: THREE.BufferAttribute = p.geometry.getAttribute(
          "normal",
        ) as THREE.BufferAttribute;
        totalPosBytes += posAttr.array.byteLength;
        posAttr.onUploadCallback();
        normAttr.onUploadCallback();
      }

      posBuf[0] = posBuf[0]! + 0.02;
      morphBufs[0]![0] = morphBufs[0]![0]! + 0.015;
      let partialDiag: IAutoMovieRenderShapeDiagnostics | undefined;
      live.applyShape({
        positions: new Map([["tube", posBuf]]),
        normals: new Map([["tube", normBuf]]),
        morphDeltas: new Map([["tube", morphUpdates]]),
        onDiagnostics: (d: IAutoMovieRenderShapeDiagnostics): void => {
          partialDiag = d;
        },
      });
      assert.ok(partialDiag !== undefined);
      assert.ok(
        partialDiag.restUploadBytes > 0 &&
          partialDiag.restUploadBytes < totalPosBytes,
      );
      assert.ok(partialDiag.morphUploadBytes > 0);

      // Queue a second sparse edit on a different vertex before draw so both ranges stay queued.
      const lastVertexOffset: number = posBuf.length - 3;
      posBuf[lastVertexOffset] = posBuf[lastVertexOffset]! - 0.02;
      live.applyShape({
        positions: new Map([["tube", posBuf]]),
        normals: new Map([["tube", normBuf]]),
      });

      let sawQueuedPartialRanges: boolean = false;
      let sawMorphLayout: boolean = false;
      for (const p of pieces) {
        const posAttr: THREE.BufferAttribute = p.geometry.getAttribute(
          "position",
        ) as THREE.BufferAttribute;
        if (posAttr.updateRanges.length > 0) {
          sawQueuedPartialRanges = true;
          for (const range of posAttr.updateRanges) {
            assert.ok(range.count > 0 && range.count < posAttr.array.length);
          }
        }
        const layout: ISparseMorphLayout | undefined = readSparseMorphLayout(
          p.geometry,
        );
        if (layout !== undefined) {
          sawMorphLayout = true;
          // Conservatively full texture uploads keep updateRanges empty across contexts/renderers.
          assert.equal(layout.posEntryTexture.updateRanges.length, 0);
        }
      }
      assert.equal(sawQueuedPartialRanges, true);
      assert.equal(sawMorphLayout, true);

      // 4. Mutating caller restFrames after snapshot still triggers rebind cleanly.
      mutableFrames.spine.flexion.neutral = 20;
      let frameChangeDiag: IAutoMovieRenderShapeDiagnostics | undefined;
      live.applyShape({
        restFrames: mutableFrames,
        onDiagnostics: (d: IAutoMovieRenderShapeDiagnostics): void => {
          frameChangeDiag = d;
        },
      });
      assert.equal(frameChangeDiag!.restBonesUpdated, 0);
      assert.equal(frameChangeDiag!.poseWriterRebound, true);
    } finally {
      live.dispose();
      template.dispose(true);
    }
  });

  test("preserves pending full VBO rewrite across contact mark and multi-renderer draw, rebases Float64 contact rest when matching deformed VBO, and keeps multi-row morph textures full across contexts", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const geometry: IAutoMovieModel["parts"][number]["geometry"] =
      model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    mesh.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };

    // Ensure at least one target carries >= 25 entries so posEntrySize.y > 1 (true multi-row CSR texture).
    const vertexCount: number = mesh.positions.length / 3;
    const multiIndices: number[] = [];
    const multiPositions: number[] = [];
    const multiCount: number = Math.min(vertexCount, 25);
    for (let k: number = 0; k < multiCount; ++k) {
      multiIndices.push(k);
      multiPositions.push(0.005, 0, 0);
    }
    mesh.targets = [
      ...mesh.targets!,
      {
        name: "multiRow",
        indices: multiIndices,
        positions: multiPositions,
        normals: null,
      },
    ];

    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const live: IAutoMovieRenderModelInstance = template.instantiate();
    const neutralPose: IAutoMoviePose = {
      skeleton: "tube-rig",
      root: null,
      joints: [],
    };
    const bentPose: IAutoMoviePose = {
      skeleton: "tube-rig",
      root: null,
      joints: [{ bone: "spine", flexion: 150, abduction: null, twist: null }],
    };

    try {
      const posBuf: Float64Array = Float64Array.from(mesh.positions);
      const normBuf: Float64Array = Float64Array.from(
        radialNormals(Array.from(posBuf)),
      );
      const multiDeltaBuf: Float32Array = Float32Array.from(multiPositions);

      // 1. Initial detach + simulated Renderer A initial GPU upload.
      live.applyShape({
        positions: new Map([["tube", posBuf]]),
        normals: new Map([["tube", normBuf]]),
        morphDeltas: new Map([
          [
            "tube",
            [
              {
                name: "multiRow",
                indices: multiIndices,
                positions: multiDeltaBuf,
                normals: null,
              },
            ],
          ],
        ]),
      });
      const pieces: PosedSkinnedMesh[] = piecesOf(live);
      let multiRowLayout: ISparseMorphLayout | undefined;
      for (const p of pieces) {
        const posAttr: THREE.BufferAttribute = p.geometry.getAttribute(
          "position",
        ) as THREE.BufferAttribute;
        const normAttr: THREE.BufferAttribute = p.geometry.getAttribute(
          "normal",
        ) as THREE.BufferAttribute;
        posAttr.onUploadCallback();
        normAttr.onUploadCallback();
        const layout: ISparseMorphLayout | undefined = readSparseMorphLayout(
          p.geometry,
        );
        if (layout !== undefined && layout.names.includes("multiRow")) {
          multiRowLayout = layout;
          assert.ok(layout.posEntrySize.y > 1);
          layout.posEntryTexture.onUpdate?.(layout.posEntryTexture);
        }
      }
      assert.ok(multiRowLayout !== undefined);

      // 2. Multi-row morph texture: single-entry edit after Renderer A upload keeps updateRanges empty
      //    so Renderer B or a restored WebGL context initializes all rows completely.
      const versionBeforeMorphEdit: number = multiRowLayout.version;
      multiDeltaBuf[0] = multiDeltaBuf[0]! + 0.01;
      let multiMorphDiag: IAutoMovieRenderShapeDiagnostics | undefined;
      live.applyShape({
        morphDeltas: new Map([
          [
            "tube",
            [
              {
                name: "multiRow",
                indices: multiIndices,
                positions: multiDeltaBuf,
                normals: null,
              },
            ],
          ],
        ]),
        onDiagnostics: (d: IAutoMovieRenderShapeDiagnostics): void => {
          multiMorphDiag = d;
        },
      });
      assert.equal(multiRowLayout.posEntryTexture.updateRanges.length, 0);
      assert.equal(multiRowLayout.version, versionBeforeMorphEdit + 1);
      assert.equal(
        multiMorphDiag!.morphUploadBytes,
        multiRowLayout.posEntries.byteLength,
      );

      // 3. Full VBO rewrite (>50% vertices) emits explicit [0, totalFloats) range so
      //    subsequent contact `applyPose(bent)` before draw cannot narrow away non-contact edits.
      for (let i: number = 0; i < posBuf.length; i += 3)
        posBuf[i] = posBuf[i]! * 1.15;
      live.applyShape({
        positions: new Map([["tube", posBuf]]),
        normals: new Map([["tube", normBuf]]),
      });
      for (const p of pieces) {
        const posAttr: THREE.BufferAttribute = p.geometry.getAttribute(
          "position",
        ) as THREE.BufferAttribute;
        assert.equal(posAttr.updateRanges.length, 1);
        assert.equal(posAttr.updateRanges[0]!.start, 0);
        assert.equal(posAttr.updateRanges[0]!.count, posAttr.array.length);
      }

      live.applyPose(bentPose);
      for (const p of pieces) {
        const posAttr: THREE.BufferAttribute = p.geometry.getAttribute(
          "position",
        ) as THREE.BufferAttribute;
        assert.ok(posAttr.updateRanges.length >= 1);
        assert.equal(posAttr.updateRanges[0]!.start, 0);
        assert.equal(posAttr.updateRanges[0]!.count, posAttr.array.length);
      }

      // Simulate independent Renderer B creating its buffer first (`onUploadCallback` without clearing
      // updateRanges), followed by a sparse edit before Renderer A draws: full range [0, len) remains intact.
      for (const p of pieces) {
        const posAttr: THREE.BufferAttribute = p.geometry.getAttribute(
          "position",
        ) as THREE.BufferAttribute;
        posAttr.onUploadCallback();
      }
      posBuf[0] = posBuf[0]! + 0.005;
      live.applyShape({
        positions: new Map([["tube", posBuf]]),
        normals: new Map([["tube", normBuf]]),
      });
      for (const p of pieces) {
        const posAttr: THREE.BufferAttribute = p.geometry.getAttribute(
          "position",
        ) as THREE.BufferAttribute;
        assert.equal(posAttr.updateRanges[0]!.start, 0);
        assert.equal(posAttr.updateRanges[0]!.count, posAttr.array.length);
      }

      // Simulate Renderer A updateBuffer (clears updateRanges then fires onUploadCallback),
      // then verify next single-vertex edit resumes emitting a partial updateRange.
      for (const p of pieces) {
        const posAttr: THREE.BufferAttribute = p.geometry.getAttribute(
          "position",
        ) as THREE.BufferAttribute;
        posAttr.clearUpdateRanges();
        posAttr.onUploadCallback();
      }
      posBuf[0] = posBuf[0]! + 0.005;
      live.applyShape({
        positions: new Map([["tube", posBuf]]),
        normals: new Map([["tube", normBuf]]),
      });
      let resumedPartial: boolean = false;
      for (const p of pieces) {
        const posAttr: THREE.BufferAttribute = p.geometry.getAttribute(
          "position",
        ) as THREE.BufferAttribute;
        if (
          posAttr.updateRanges.length === 1 &&
          posAttr.updateRanges[0]!.count < posAttr.array.length
        )
          resumedPartial = true;
      }
      assert.equal(resumedPartial, true);

      // 4. Contact Float64 rest rebase: applyPose(bent) shifts live VBO away from rest `posBuf`.
      //    Setting new rest equal to that live deformed Float32 VBO (zero VBO diff!) MUST still
      //    rebase `part.contact` so subsequent `applyPose(neutral)` preserves it instead of restoring stale `posBuf`.
      live.applyPose(bentPose);
      const deformedRest: Float64Array = new Float64Array(posBuf.length);
      for (const p of pieces) {
        const posAttr: THREE.BufferAttribute = p.geometry.getAttribute(
          "position",
        ) as THREE.BufferAttribute;
        const map: Int32Array | undefined =
          p.geometry.userData.automovieSourceVertices;
        for (let local: number = 0; local < posAttr.count; ++local) {
          const src: number = map?.[local] ?? local;
          deformedRest[3 * src] = posAttr.getX(local);
          deformedRest[3 * src + 1] = posAttr.getY(local);
          deformedRest[3 * src + 2] = posAttr.getZ(local);
        }
      }
      let maxBentDiff: number = 0;
      for (let i: number = 0; i < posBuf.length; ++i) {
        const diff: number = Math.abs(deformedRest[i]! - posBuf[i]!);
        if (diff > maxBentDiff) maxBentDiff = diff;
      }
      assert.ok(maxBentDiff > 1e-4);

      live.applyShape({
        positions: new Map([["tube", deformedRest]]),
        normals: new Map([["tube", normBuf]]),
      });
      live.applyPose(neutralPose);
      compareRest(live, Array.from(deformedRest));

      // Sub-Float32 edit (1e-9 m) also triggers Float64 contact rest snapshot update cleanly.
      const subF32Rest: Float64Array = deformedRest.slice();
      subF32Rest[1] = subF32Rest[1]! + 1e-9;
      live.applyShape({
        positions: new Map([["tube", subF32Rest]]),
        normals: new Map([["tube", normBuf]]),
      });
      live.applyPose(neutralPose);
      compareRest(live, Array.from(subF32Rest));
    } finally {
      live.dispose();
      template.dispose(true);
    }
  });

  test("advances the shape revision on committed rest changes alone, never on contact projection", (): void => {
    const model: IAutoMovieModel = createMorphRegionTubeModel();
    const geometry: IAutoMovieModel["parts"][number]["geometry"] =
      model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    // Rings 0 to 7 ride the hips and rings 9 to 16 the spine, which a
    // 150 degree flexion presses together.
    const vertexRegions: number[] = Array.from(
      { length: mesh.positions.length / 3 },
      (_: unknown, i: number): number => (i < 16 * 8 ? 0 : i >= 16 * 9 ? 1 : -1),
    );
    mesh.contact = {
      regions: [0, 1].map((r: number): IAutoMovieImplicitRegion => {
        const field: IAutoMovieImplicitRegion | null =
          AutoMovieGeometryImplicitSkinning.fitRegion(
            mesh.positions,
            mesh.normals!,
            vertexRegions.flatMap((v: number, i: number): number[] => (v === r ? [i] : [])),
            [0, r, 0, 0, r + 1, 0],
            [r === 1, r === 0],
            40,
          );
        assert.ok(field);
        return field;
      }),
      vertexRegions,
      carriers: ["hips", "spine"],
      pairs: [[0, 1]],
      clearance: 0.00025,
    };
    const neutral: IAutoMoviePose = { skeleton: "tube-rig", root: null, joints: [] };
    const bent: IAutoMoviePose = {
      ...neutral,
      joints: [{ bone: "spine", flexion: 150, abduction: null, twist: null }],
    };
    const template: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const live: IAutoMovieRenderModelInstance = template.instantiate();
    const sibling: IAutoMovieRenderModelInstance = template.instantiate();
    try {
      assert.equal(live.shapeRevision, 0);
      const prepared: Map<PosedSkinnedMesh, THREE.BufferGeometry> = new Map(
        piecesOf(live).map(
          (piece: PosedSkinnedMesh): [PosedSkinnedMesh, THREE.BufferGeometry] => [piece, piece.geometry],
        ),
      );

      // Contact copies the pieces it writes, as a rest write would, and
      // leaves the revision; so do empty and unchanged updates.
      let moved: number = 0;
      live.applyPose(bent, (_ms: number, _regions: number, vertices: number): void => {
        moved += vertices;
      });
      assert.ok(moved > 0);
      const copied: PosedSkinnedMesh[] = piecesOf(live).filter(
        (piece: PosedSkinnedMesh): boolean => piece.geometry !== prepared.get(piece),
      );
      assert.ok(copied.length > 0);
      assert.equal(live.detachedGpuBytes!.detachedGeometryCount, copied.length);
      assert.equal(live.shapeRevision, 0);
      live.applyPose(neutral);
      live.applyShape({});
      live.applyShape({ restTransforms: { spine: model.skeleton!.bones[1]!.rest } });
      assert.equal(live.shapeRevision, 0);

      // A rest write after contact keeps the contact copies, so geometry
      // identity cannot reveal it; the revision does.
      live.applyPose(bent);
      const copies: THREE.BufferGeometry[] = copied.map(
        (piece: PosedSkinnedMesh): THREE.BufferGeometry => piece.geometry,
      );
      const widened: number[] = widenedPositions(mesh);
      live.applyShape({ positions: new Map([["tube", widened]]) });
      copied.forEach((piece: PosedSkinnedMesh, i: number): void => assert.equal(piece.geometry, copies[i]));
      assert.equal(live.shapeRevision, 1);
      live.applyShape({ positions: new Map([["tube", widened]]) });
      assert.equal(live.shapeRevision, 1);

      // Normals, morph deltas and bone rests each advance it once.
      live.applyShape({
        positions: new Map([["tube", widened]]),
        normals: new Map([["tube", radialNormals(widened)]]),
      });
      assert.equal(live.shapeRevision, 2);
      live.applyShape({
        morphDeltas: new Map([["tube", mesh.targets!.map(
          (target: NonNullable<IAutoMovieMesh["targets"]>[number]): IAutoMovieRenderShapeMorphDelta => ({
            name: target.name,
            indices: target.indices ?? null,
            positions: Float32Array.from(target.positions, (value: number): number => 2 * value),
            normals: null,
          }),
        )]]),
      });
      assert.equal(live.shapeRevision, 3);
      live.applyShape({
        restTransforms: {
          spine: { translation: { x: 0, y: 1.05, z: 0 }, rotation: IDENTITY_ROTATION, scale: UNIT_SCALE },
        },
      });
      assert.equal(live.shapeRevision, 4);

      // An entry left out writes nothing and keeps it. A write that fails may
      // be partial, so it advances it.
      assertNamed(live, (): void => live.applyShape({ positions: new Map([["tube", [0, 0, 0]]]) }), /position components/);
      assert.equal(live.shapeRevision, 4);
      const pieces: PosedSkinnedMesh[] = piecesOf(live);
      pieces[pieces.length - 1]!.geometry.deleteAttribute("position");
      assert.throws(
        (): void => live.applyShape({ positions: new Map([["tube", mesh.positions]]) }),
        /must be a buffer attribute/,
      );
      assert.equal(live.shapeRevision, 5);
      assert.equal(sibling.shapeRevision, 0);

      live.dispose();
      assert.throws((): number => live.shapeRevision, /disposed/);
    } finally {
      live.dispose();
      sibling.dispose();
      template.dispose(true);
    }
  });
});

/** The call draws on and leaves one fault that names what did not fit. */
function assertNamed(instance: IAutoMovieRenderModelInstance, call: () => void, message: RegExp): void {
  call();
  const faults: ReturnType<typeof readDrawFaults> = readDrawFaults(instance.model.object);
  assert.equal(faults.length, 1);
  assert.equal(faults[0]!.code, "shape-entry");
  assert.match(faults[0]!.message, message);
}
