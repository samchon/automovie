import type { IAutoMovieGeometry, IAutoMovieMesh, IAutoMovieModel } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { bendTube } from "../test/render/bendTube";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { applyTargetWeights } from "./applyTargetWeights";

for (const method of ["linear", "dual-quaternion"] as const)
  test(`the projected tube's normals follow its surface under ${method}`, (): void => {
    const model: IAutoMovieModel = createSkinnedTubeModel(method);
    const geometry: IAutoMovieGeometry = model.parts[0]!.geometry;
    assert.equal(geometry.type, "mesh");
    const source: IAutoMovieMesh = geometry.mesh;
    source.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };
    // Perturb both a mixed ring and a neighbour reached only while
    // reconstructing the normal support.
    source.targets = [{
      name: "mouthSmileLeft",
      indices: [5 * 16, 8 * 16],
      positions: [0.01, 0, 0, 0.02, 0, 0],
      normals: [0, 0.1, 0, 0, 0.2, 0],
    }];

    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const other: IAutoMovieRenderModelInstance = prepared.instantiate();
    // The same skin without its strain gives the surface that the strain starts from.
    const { strain: _, ...skin } = source.skin!;
    const bareModel: IAutoMovieRenderPreparedModel = prepareSceneModel({
      ...model,
      parts: [{ ...model.parts[0]!, geometry: { type: "mesh", mesh: { ...source, skin } } }],
    });
    const bare: IAutoMovieRenderModelInstance = bareModel.instantiate();
    try {
      for (const one of [instance, bare]) {
        applyTargetWeights(one.model.object, new Map([["mouthSmileLeft", 1]]));
        one.applyPose(bendTube(65));
      }
      const { positions, turns } = collect(instance);
      const expected: ArrayLike<number> = shade(positions);
      const before: ArrayLike<number> = shade(collect(bare).positions);
      let added: number = 0;
      for (let i: number = 6 * 16; i < 11 * 16; ++i) {
        const turn: THREE.Vector3 = new THREE.Vector3().fromArray(turns, 3 * i);
        added = Math.max(added, turn.length());
        const drawn: THREE.Vector3 = turn.add(new THREE.Vector3().fromArray(before, 3 * i));
        const error: number = drawn.distanceTo(new THREE.Vector3().fromArray(expected, 3 * i));
        assert.ok(error < 1e-5, `vertex ${i} error ${error}`);
      }
      assert.ok(added > 0.01, `the strain adds ${added}`);
      assertRest(instance, false);
      assertRest(other, true);
      applyTargetWeights(instance.model.object, new Map());
      instance.applyPose(bendTube());
      assertRest(instance, true);
    } finally {
      bareModel.dispose(true);
      prepared.dispose(true);
    }

    /** The unit normals of a whole surface. */
    function shade(positions: Float32Array): ArrayLike<number> {
      const full: THREE.BufferGeometry = new THREE.BufferGeometry();
      full.setIndex(Array.from(source.indices!));
      full.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      full.computeVertexNormals();
      return full.getAttribute("normal").array;
    }

    /** The normals at rest are never written, and a skin at rest adds nothing to them. */
    function assertRest(target: IAutoMovieRenderModelInstance, still: boolean): void {
      target.model.object.traverse((piece: THREE.Object3D): void => {
        if (!isAutoMovieSkinnedMesh(piece)) return;
        const { geometry } = piece;
        const map: Int32Array | undefined = geometry.userData.automovieSourceVertices;
        const normal = geometry.getAttribute("normal");
        for (let k: number = 0; k < normal.count; ++k)
          assert.deepEqual(
            [normal.getX(k), normal.getY(k), normal.getZ(k)],
            Array.from(source.normals!.slice(3 * (map?.[k] ?? k), 3 * (map?.[k] ?? k) + 3), Math.fround),
          );
        if (still && geometry.hasAttribute("skinTurn"))
          assert.ok(Array.from(geometry.getAttribute("skinTurn").array).every((x): boolean => x === 0));
      });
    }

    /** The posed points, and what is added to each normal as the joints turn it. */
    function collect(target: IAutoMovieRenderModelInstance): { readonly positions: Float32Array; readonly turns: Float32Array } {
      const positions: Float32Array = new Float32Array(source.positions.length);
      const turns: Float32Array = new Float32Array(source.positions.length);
      target.model.object.updateMatrixWorld(true);
      target.model.object.traverse((piece: THREE.Object3D): void => {
        if (!isAutoMovieSkinnedMesh(piece)) return;
        const { geometry } = piece;
        const map: Int32Array | undefined = geometry.userData.automovieSourceVertices;
        const turn = geometry.hasAttribute("skinTurn") ? geometry.getAttribute("skinTurn") : null;
        const p: THREE.Vector3 = new THREE.Vector3();
        const n: THREE.Vector4 = new THREE.Vector4();
        for (let k: number = 0; k < geometry.getAttribute("position").count; ++k) {
          const v: number = map?.[k] ?? k;
          piece.getVertexPosition(k, p).toArray(positions, 3 * v);
          if (turn === null) continue;
          n.set(turn.getX(k), turn.getY(k), turn.getZ(k), 0);
          piece.applyBoneTransform(k, n);
          p.set(n.x, n.y, n.z).toArray(turns, 3 * v);
        }
      });
      return { positions, turns };
    }
  });
