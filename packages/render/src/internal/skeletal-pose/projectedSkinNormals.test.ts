import type { IAutoMovieGeometry, IAutoMovieMesh, IAutoMovieModel, IAutoMoviePose } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { readSparseMorphLayout } from "../scene-assembly/readSparseMorphLayout";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { applySceneExpression } from "./applySceneExpression";
import { evaluateSparseMorphNormal } from "./evaluateSparseMorphNormal";

for (const method of ["linear", "dual-quaternion"] as const)
  for (const scaled of [false, true])
    test(`the projected tube's normals follow its surface under ${method} with helper scale ${scaled}`, (): void => {
      const model: IAutoMovieModel = createSkinnedTubeModel(method);
      const geometry: IAutoMovieGeometry = model.parts[0]!.geometry;
      assert.equal(geometry.type, "mesh");
      const source: IAutoMovieMesh = geometry.mesh;
      source.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };
      // Perturb both a mixed ring and a neighbour reached only while
      // reconstructing the normal support. Supply a nonzero normal delta
      // so adding that delta a second time is independently observable.
      source.targets = [{
        name: "mouthSmileLeft",
        indices: [5 * 16, 8 * 16],
        positions: [0.01, 0, 0, 0.02, 0, 0],
        normals: [0, 0.1, 0, 0, 0.2, 0],
      }];
      if (scaled) {
        model.skeleton!.helpers = [{
          bone: "leftUpperArmTwist1",
          parent: "spine",
          rest: model.skeleton!.bones[0]!.rest,
          constraint: { flexion: null, abduction: null, twist: null },
        }];
        source.skin!.joints[1] = "leftUpperArmTwist1";
      }
      const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
      const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
      const other: IAutoMovieRenderModelInstance = prepared.instantiate();
      const neutral: IAutoMoviePose = { skeleton: model.skeleton!.id, root: null, joints: [] };
      const positions: Float32Array = new Float32Array(source.positions.length);
      const normals: Float32Array = new Float32Array(source.positions.length);
      const full: THREE.BufferGeometry = new THREE.BufferGeometry();
      full.setIndex(Array.from(source.indices!));
      full.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      try {
        applySceneExpression(instance.model, {
          preset: "happy", intensity: 1, blendshapes: null,
        });
        instance.applyPose({
          ...neutral,
          helpers: scaled ? [{
            bone: "leftUpperArmTwist1",
            flexion: null,
            abduction: null,
            twist: null,
            scale: { x: 1.25, y: 1, z: 0.75 },
          }] : undefined,
          joints: [{ bone: "spine", flexion: 65, abduction: null, twist: null }],
        });
        collect(instance);
        full.computeVertexNormals();
        const expected: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
          full.getAttribute("normal");
        for (let i: number = 6 * 16; i < 11 * 16; ++i) {
          const drawn: THREE.Vector3 = new THREE.Vector3().fromArray(normals, 3 * i);
          const normal: THREE.Vector3 = new THREE.Vector3().fromBufferAttribute(expected, i);
          const error: number = drawn.distanceTo(normal);
          assert.ok(error < 1e-5, `vertex ${i} error ${error}`);
        }
        collect(other, true);
        assert.deepEqual(normals, Float32Array.from(source.normals!));
        applySceneExpression(instance.model, null);
        instance.applyPose(neutral);
        collect(instance, true);
        assert.deepEqual(normals, Float32Array.from(source.normals!));
      } finally {
        full.dispose();
        other.dispose();
        instance.dispose();
        prepared.dispose(true);
      }

      function collect(target: IAutoMovieRenderModelInstance, rest: boolean = false): void {
        target.model.object.updateMatrixWorld(true);
        target.model.object.traverse((piece: THREE.Object3D): void => {
          if (!isAutoMovieSkinnedMesh(piece)) return;
          const map: Int32Array | undefined = piece.geometry.userData.automovieSourceVertices;
          const normal: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
            piece.geometry.getAttribute("normal");
          const p: THREE.Vector3 = new THREE.Vector3();
          const n: THREE.Vector4 = new THREE.Vector4();
          for (let k: number = 0; k < normal.count; ++k) {
            const v: number = map?.[k] ?? k;
            if (rest) {
              p.fromBufferAttribute(normal, k).toArray(normals, 3 * v);
              continue;
            }
            piece.getVertexPosition(k, p).toArray(positions, 3 * v);
            n.set(normal.getX(k), normal.getY(k), normal.getZ(k), 0);
            const sparse = readSparseMorphLayout(piece.geometry);
            if (sparse !== undefined && piece.morphTargetInfluences !== undefined) {
              evaluateSparseMorphNormal(sparse, k, piece.morphTargetInfluences, n);
            } else {
              for (const [i, delta] of (piece.geometry.morphAttributes.normal ?? []).entries()) {
                const weight: number = piece.morphTargetInfluences![i]!;
                n.x += weight * delta.getX(k);
                n.y += weight * delta.getY(k);
                n.z += weight * delta.getZ(k);
              }
            }
            piece.applyBoneTransform(k, n);
            p.set(n.x, n.y, n.z).normalize().toArray(normals, 3 * v);
          }
        });
      }
    });
