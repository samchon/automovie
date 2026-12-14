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
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { createMorphRegionTubeModel } from "../test/render/createMorphRegionTubeModel";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";
import { isMorphRegionMesh } from "./isMorphRegionMesh";
import { prepareSceneModel } from "./prepareSceneModel";

const IDENTITY_ROTATION: IAutoMovieTransform["rotation"] = {
  x: 0,
  y: 0,
  z: 0,
  w: 1,
};
const UNIT_SCALE: IAutoMovieTransform["scale"] = { x: 1, y: 1, z: 1 };

/** Widened rest shape: radius half again as wide, lifted 0.1 m. */
function widenedPositions(mesh: IAutoMovieMesh): number[] {
  const positions: number[] = mesh.positions.slice();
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
  positions: number[],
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
  /**
   * @evidence contracts/development/testing.md#behavioral-verification Reshape one instance, then check its rest buffers, its recomputed normals, its pose and a freshly prepared reference.
   * @evidence contracts/development/testing.md#independent-expectations The fresh preparation is built from the widened arrays, not from the update path under test.
   */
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

      // Omitted normals recompute area weighted: the tube's normals stay
      // radial and unit, at every copy including the seam duplicates.
      const normals: number[] = radialNormals(update);
      for (const piece of piecesOf(a)) {
        const attribute:
          | THREE.BufferAttribute
          | THREE.InterleavedBufferAttribute =
          piece.geometry.getAttribute("normal");
        const map: Int32Array | undefined =
          piece.geometry.userData.automovieSourceVertices;
        for (let local: number = 0; local < attribute.count; ++local) {
          const source: number = map?.[local] ?? local;
          const length: number = Math.hypot(
            attribute.getX(local),
            attribute.getY(local),
            attribute.getZ(local),
          );
          assert.ok(Math.abs(length - 1) < 1e-4, `normal length ${source}`);
          assert.ok(Math.abs(attribute.getY(local)) < 1e-6);
          assert.ok(
            Math.abs(attribute.getX(local) - normals[3 * source]!) < 1e-4 &&
              Math.abs(attribute.getZ(local) - normals[3 * source + 2]!) < 1e-4,
            `normal direction ${source}`,
          );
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

  /**
   * @evidence contracts/development/testing.md#behavioral-verification Reshape one of two instances twice and re-pose the other.
   * @evidence contracts/development/testing.md#independent-expectations The sibling's buffers equal the authored arrays and the second rewrite reuses the detached geometry.
   */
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
        (x: number, i: number): number =>
          i % 3 === 1 ? x : x * 1.1,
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

  /**
   * @evidence contracts/development/testing.md#behavioral-verification Move the spine rest frame, then articulate and compare with a rig built around the moved frame.
   * @evidence contracts/development/testing.md#independent-expectations The inverse binds are checked numerically and the bend against an independently prepared patched skeleton.
   */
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

  /**
   * @evidence contracts/development/testing.md#behavioral-verification Reshape a strain-corrected skin, bend it and return it to rest.
   * @evidence contracts/development/testing.md#independent-expectations Restored vertices equal the widened shape and restored normals the update's explicit normals, never the prepared bake.
   */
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

  /**
   * @evidence contracts/development/testing.md#behavioral-verification Every malformed update refuses before touching the scene.
   * @evidence contracts/development/testing.md#independent-expectations Lengths, part and bone ids, skeleton presence and normals pairing each carry their own refusal.
   */
  test("refuses malformed updates and skeleton-less rigs before rewriting", (): void => {
    const model: IAutoMovieModel = createSkinnedTubeModel();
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
      // An empty update is a no-op: nothing detaches.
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
});
