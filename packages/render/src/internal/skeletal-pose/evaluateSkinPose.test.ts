import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { createSkinPose } from "./createSkinPose";
import { evaluateSkinPose } from "./evaluateSkinPose";
import type { ISkinPose } from "./ISkinPose";
import type { ISkinPoseMesh } from "./ISkinPoseMesh";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { SKIN_GPU_RELATIVE_ERROR } from "./SKIN_GPU_RELATIVE_ERROR";
import { listSkinDeformations } from "./listSkinDeformations";
import { readSkinRest } from "../scene-assembly/readSkinRest";
import { writeSkinAttributes } from "../scene-assembly/writeSkinAttributes";
import { installVertexDeformations } from "../vertex-deformation/installVertexDeformations";
import { buildSparseMorphLayout } from "../scene-assembly/buildSparseMorphLayout";

interface IRigged {
  pose: ISkinPose;
  /** The second bone, 1 m above the root, that skins the second vertex. */
  tip: THREE.Bone;
}

/** Two vertices, each fully weighted to its own bone; bone 1 starts 1 m up. */
function rigged(method: ISkinPoseMesh["method"] = "linear"): IRigged {
  const root: THREE.Bone = new THREE.Bone();
  const tip: THREE.Bone = new THREE.Bone();
  tip.position.set(0, 1, 0);
  root.updateMatrixWorld(true);
  tip.updateMatrixWorld(true);
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([1, 0, 0, -1, 0, 0], 3));
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute([0, 0, 0, 0, 1, 0, 0, 0], 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0], 4));
  const pose: ISkinPose = createSkinPose({
    geometry,
    skeleton: new THREE.Skeleton([root, tip], [new THREE.Matrix4(), new THREE.Matrix4()]),
    morphTargetInfluences: undefined,
    bindMatrix: new THREE.Matrix4(),
    bindMatrixInverse: new THREE.Matrix4(),
    method,
  });
  return { pose, tip };
}

describe("evaluateSkinPose", (): void => {
  test("poses each vertex by its joints and caches the extent, radius and float32 padding", (): void => {
    const methods: ISkinPoseMesh["method"][] = ["linear", "dual-quaternion"];
    for (const method of methods) {
      const { pose } = rigged(method);
      evaluateSkinPose(pose);
      assert.deepEqual([...pose.posed], [1, 0, 0, -1, 1, 0], method);
      assert.deepEqual([pose.extent.min.toArray(), pose.extent.max.toArray()], [[-1, 0, 0], [1, 1, 0]]);
      assert.equal(pose.radius, Math.hypot(1, 0.5));
      assert.equal(pose.padding, 1 * SKIN_GPU_RELATIVE_ERROR);
    }
  });

  test("keeps the cache under the same key and follows a moved bone once the table is checked", (): void => {
    const { pose, tip } = rigged();
    evaluateSkinPose(pose);
    const posed: Float32Array = pose.posed;
    tip.position.y = 3;
    tip.updateMatrixWorld(true);
    evaluateSkinPose(pose);
    assert.equal(pose.posed[4], 1);
    evaluateSkinPose(pose, true);
    assert.equal(pose.posed, posed);
    assert.equal(pose.posed[4], 3);
  });

  test("morphs through three's own query while an influence is live", (): void => {
    const { pose } = rigged();
    // A relative target lifts the first vertex 2 m in z; half its influence lifts it 1 m.
    const influences: number[] = [0.5];
    pose.mesh.geometry.morphAttributes.position = [new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 0], 3)];
    pose.mesh.geometry.morphTargetsRelative = true;
    pose.mesh.morphTargetInfluences = influences;
    evaluateSkinPose(pose);
    assert.deepEqual([...pose.posed], [1, 0, 1, -1, 1, 0]);
    assert.equal(pose.poseMorphs.length, 1);
    influences[0] = 0;
    evaluateSkinPose(pose);
    assert.deepEqual([...pose.posed], [1, 0, 0, -1, 1, 0]);
    assert.equal(pose.poseMorphs.length, 0);
  });

  test("leaves an empty mesh with an empty extent and no padding", (): void => {
    const { pose } = rigged();
    for (const name of ["position", "skinIndex", "skinWeight"])
      pose.mesh.geometry.setAttribute(name, new THREE.Float32BufferAttribute([], name === "position" ? 3 : 4));
    evaluateSkinPose(pose);
    assert.ok(pose.extent.isEmpty());
    assert.deepEqual([pose.posed.length, pose.radius, pose.padding], [0, 0, 0]);
  });

  test("matches packed typed-array fast path bit-exactly against interleaved attribute fallback for linear and dual-quaternion skinning", (): void => {
    const rawPositions: number[] = [
      1.25, -0.5, 0.75,
      -0.75, 2.0, -1.5,
      0.0, -0, 3.25,
    ];
    const rawIndices: number[] = [
      0, 1, 0, 0,
      1, 0, 0, 0,
      0, 1, 0, 0,
    ];
    const rawWeights: number[] = [
      0.75, 0.25, 0, 0,
      0.5, 0.5, 0, 0,
      1, 0, 0, 0,
    ];

    for (const method of ["linear", "dual-quaternion"] as const) {
      const makeSkeleton = (): THREE.Skeleton => {
        const root: THREE.Bone = new THREE.Bone();
        const tip: THREE.Bone = new THREE.Bone();
        tip.position.set(0.5, 1.25, -0.25);
        tip.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 3);
        root.updateMatrixWorld(true);
        tip.updateMatrixWorld(true);
        return new THREE.Skeleton([root, tip], [new THREE.Matrix4(), new THREE.Matrix4()]);
      };

      const packedGeom: THREE.BufferGeometry = new THREE.BufferGeometry();
      packedGeom.setAttribute("position", new THREE.Float32BufferAttribute(rawPositions, 3));
      packedGeom.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(rawIndices, 4));
      packedGeom.setAttribute("skinWeight", new THREE.Float32BufferAttribute(rawWeights, 4));
      const packedPose: ISkinPose = createSkinPose({
        geometry: packedGeom,
        skeleton: makeSkeleton(),
        morphTargetInfluences: undefined,
        bindMatrix: new THREE.Matrix4(),
        bindMatrixInverse: new THREE.Matrix4(),
        method,
      });

      // Interleaved attributes force readPackedSkinAttribute to return null (getter fallback path).
      let getXReads: number = 0;
      class CountingInterleavedPosition extends THREE.InterleavedBufferAttribute {
        public override getX(index: number): number {
          ++getXReads;
          return super.getX(index);
        }
      }
      const interleavedGeom: THREE.BufferGeometry = new THREE.BufferGeometry();
      const posInterleaved: THREE.InterleavedBuffer = new THREE.InterleavedBuffer(
        new Float32Array([
          1.25, -0.5, 0.75, 99,
          -0.75, 2.0, -1.5, 99,
          0.0, -0, 3.25, 99,
        ]),
        4,
      );
      interleavedGeom.setAttribute("position", new CountingInterleavedPosition(posInterleaved, 3, 0));
      interleavedGeom.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(rawIndices, 4));
      interleavedGeom.setAttribute("skinWeight", new THREE.Float32BufferAttribute(rawWeights, 4));
      const fallbackPose: ISkinPose = createSkinPose({
        geometry: interleavedGeom,
        skeleton: makeSkeleton(),
        morphTargetInfluences: undefined,
        bindMatrix: new THREE.Matrix4(),
        bindMatrixInverse: new THREE.Matrix4(),
        method,
      });

      evaluateSkinPose(packedPose);
      evaluateSkinPose(fallbackPose);
      assert.equal(getXReads, 3, `${method}: first evaluate reads each vertex once`);
      assert.equal(packedPose.posed.length, fallbackPose.posed.length);
      for (let i: number = 0; i < packedPose.posed.length; ++i)
        assert.ok(
          Object.is(packedPose.posed[i], fallbackPose.posed[i]),
          `${method} float ${i}: ${packedPose.posed[i]} vs ${fallbackPose.posed[i]}`,
        );
      assert.ok(Object.is(packedPose.radius, fallbackPose.radius));
      assert.ok(Object.is(packedPose.padding, fallbackPose.padding));

      // Cache hit: repeated evaluate performs zero vertex reads and reuses exact Float32Array identity.
      const cachedBuffer: Float32Array = fallbackPose.posed;
      for (let repeat: number = 0; repeat < 4; ++repeat) evaluateSkinPose(fallbackPose);
      assert.equal(getXReads, 3, `${method}: cache hits perform zero vertex reads`);
      assert.equal(fallbackPose.posed, cachedBuffer);
    }
  });

  test("isolates posed Float32Array storage across large, empty, and small mesh transitions without stale tail leakage", (): void => {
    const { pose } = rigged();
    // Start with 4 vertices.
    pose.mesh.geometry.setAttribute("position", new THREE.Float32BufferAttribute([10, 0, 0, 20, 0, 0, 30, 0, 0, 40, 0, 0], 3));
    pose.mesh.geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4));
    pose.mesh.geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
    evaluateSkinPose(pose);
    assert.equal(pose.posed.length, 12);
    assert.equal(pose.extent.max.x, 40);

    // Transition to empty (0 vertices).
    pose.mesh.geometry.setAttribute("position", new THREE.Float32BufferAttribute([], 3));
    pose.mesh.geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute([], 4));
    pose.mesh.geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute([], 4));
    evaluateSkinPose(pose);
    assert.equal(pose.posed.length, 0);
    assert.ok(pose.extent.isEmpty());
    assert.deepEqual([pose.radius, pose.padding], [0, 0]);

    // Transition to 1 vertex: buffer length, extent, radius, and padding reflect only that vertex.
    pose.mesh.geometry.setAttribute("position", new THREE.Float32BufferAttribute([2, 0, 0], 3));
    pose.mesh.geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute([0, 0, 0, 0], 4));
    pose.mesh.geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute([1, 0, 0, 0], 4));
    evaluateSkinPose(pose);
    assert.deepEqual([...pose.posed], [2, 0, 0]);
    assert.deepEqual([pose.extent.min.toArray(), pose.extent.max.toArray()], [[2, 0, 0], [2, 0, 0]]);
    assert.equal(pose.radius, 0);
    assert.equal(pose.padding, 2 * SKIN_GPU_RELATIVE_ERROR);
  });

  test("blends and normalizes eight influences of a vertex with either method", (): void => {
    const bones: THREE.Bone[] = Array.from({ length: 8 }, (_: unknown, i: number): THREE.Bone => {
      const b: THREE.Bone = new THREE.Bone();
      b.position.set(0.1 * i, 0.2 * i, -0.05 * i);
      b.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.12 * i);
      b.updateMatrixWorld(true);
      return b;
    });
    const inv: THREE.Matrix4[] = bones.map((): THREE.Matrix4 => new THREE.Matrix4());
    const weights8: number[] = [0.22, 0.18, 0.15, 0.12, 0.11, 0.09, 0.07, 0.06];
    const p0: THREE.Vector3 = new THREE.Vector3(0.3, -0.2, 0.4);

    // Independent analytical 8-bone linear blend reference.
    const refLinear: THREE.Vector3 = new THREE.Vector3();
    for (let i: number = 0; i < 8; ++i) {
      const v: THREE.Vector3 = p0.clone().applyMatrix4(bones[i]!.matrixWorld);
      refLinear.addScaledVector(v, weights8[i]!);
    }

    for (const method of ["linear", "dual-quaternion"] as const) {
      const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute([p0.x, p0.y, p0.z], 3));
      writeSkinAttributes({
        geometry,
        binding: { boneIndices: [7, 6, 5, 4, 3, 2, 1, 0], weights: weights8.map((weight: number): number => 2 * weight).reverse() },
        width: 8,
        own: <T>(resource: T): T => resource,
      });
      assert.deepEqual([...geometry.getAttribute("skinIndex").array], [0, 1, 2, 3]);

      const skeleton: THREE.Skeleton = new THREE.Skeleton(bones, inv);
      const mesh: PosedSkinnedMesh = new PosedSkinnedMesh(
        geometry,
        new THREE.MeshStandardMaterial(),
        method,
      );
      mesh.bind(skeleton, new THREE.Matrix4());
      mesh.normalizeSkinWeights();
      const w0 = geometry.getAttribute("skinWeight");
      const rest: Float32Array = readSkinRest(geometry)!.pairs;
      const sum8: number =
        w0.getX(0) + w0.getY(0) + w0.getZ(0) + w0.getW(0) +
        rest[1]! + rest[3]! + rest[5]! + rest[7]!;
      assert.ok(Math.abs(sum8 - 1) < 1e-6, `${method}: sum8=${sum8}`);

      const viaMesh: THREE.Vector3 = p0.clone();
      mesh.applyBoneTransform(0, viaMesh);

      const pose: ISkinPose = createSkinPose({
        geometry,
        skeleton,
        morphTargetInfluences: undefined,
        bindMatrix: new THREE.Matrix4(),
        bindMatrixInverse: new THREE.Matrix4(),
        method,
      });
      evaluateSkinPose(pose);

      // PosedSkinnedMesh.applyBoneTransform and evaluateSkinPose must agree within 1e-6 m.
      assert.ok(
        Math.hypot(
          viaMesh.x - pose.posed[0]!,
          viaMesh.y - pose.posed[1]!,
          viaMesh.z - pose.posed[2]!,
        ) < 1e-6,
        `${method}: applyBoneTransform vs evaluateSkinPose mismatch`,
      );
      if (method === "linear") {
        assert.ok(
          viaMesh.distanceTo(refLinear) < 1e-6,
          `linear 8-slot mismatch: ${viaMesh.toArray()} vs ${refLinear.toArray()}`,
        );
      }
      // Verify shader injection rewrites both linear and DQ vertex shaders cleanly.
      const mat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
      installVertexDeformations(mat, listSkinDeformations({ dualQuaternion: method === "dual-quaternion", skinRest: true, skinSlopes: true, sparseMorph: false }));
      const shader = {
        uniforms: {} as Record<string, THREE.IUniform>,
        vertexShader:
          "#include <skinning_pars_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <skinning_vertex>",
        fragmentShader: "",
      };
      mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
      const read: number = shader.vertexShader.indexOf("vec2 automovieSkinRest( const in int k )");
      assert.ok(read >= 0 && shader.vertexShader.indexOf("automovieSkinRest( k )") > read, `${method}: the rest is read before its function`);
      assert.equal(shader.uniforms.automovieSkinRestPairs?.value instanceof THREE.DataArrayTexture, true);
      assert.equal(shader.uniforms.automovieSkinSlopes?.value instanceof THREE.DataArrayTexture, true);
      assert.equal(shader.vertexShader.split("automovieBlend * skinTurn").length, 2, `${method}: one law of the normal`);
      mat.dispose();
    }
  });

  test("matches packed sparse-morph fast path bit-exactly against interleaved fallback", (): void => {
    const rawPositions: number[] = [
      1.25, -0.5, 0.75,
      -0.75, 2.0, -1.5,
      0.0, 0.25, 3.25,
    ];
    const rawIndices: number[] = [0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0];
    const rawWeights: number[] = [0.75, 0.25, 0, 0, 0.5, 0.5, 0, 0, 1, 0, 0, 0];
    const targets = [
      { name: "smile", indices: [0, 2], positions: [0.1, -0.2, 0.3, -0.15, 0.05, 0.25], normals: null },
      { name: "blink", indices: [0, 1], positions: [0.02, 0.04, -0.06, 0.12, -0.08, 0.01], normals: null },
    ];
    const influences: number[] = [0.65, 0.4];

    for (const method of ["linear", "dual-quaternion"] as const) {
      const makeSkeleton = (): THREE.Skeleton => {
        const root: THREE.Bone = new THREE.Bone();
        const tip: THREE.Bone = new THREE.Bone();
        tip.position.set(0.3, 1.1, -0.2);
        tip.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.7);
        root.updateMatrixWorld(true);
        tip.updateMatrixWorld(true);
        return new THREE.Skeleton([root, tip], [new THREE.Matrix4(), new THREE.Matrix4()]);
      };

      const layout = buildSparseMorphLayout(targets, 3);
      try {
        const packedGeom: THREE.BufferGeometry = new THREE.BufferGeometry();
        packedGeom.setAttribute("position", new THREE.Float32BufferAttribute(rawPositions, 3));
        packedGeom.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(rawIndices, 4));
        packedGeom.setAttribute("skinWeight", new THREE.Float32BufferAttribute(rawWeights, 4));
        packedGeom.userData.automovieMorphLayout = layout;
        const packedPose: ISkinPose = createSkinPose({
          geometry: packedGeom,
          skeleton: makeSkeleton(),
          morphTargetInfluences: influences,
          bindMatrix: new THREE.Matrix4(),
          bindMatrixInverse: new THREE.Matrix4(),
          method,
        });

        const fallbackGeom: THREE.BufferGeometry = new THREE.BufferGeometry();
        const interleaved: THREE.InterleavedBuffer = new THREE.InterleavedBuffer(
          new Float32Array([
            1.25, -0.5, 0.75, 0,
            -0.75, 2.0, -1.5, 0,
            0.0, 0.25, 3.25, 0,
          ]),
          4,
        );
        fallbackGeom.setAttribute("position", new THREE.InterleavedBufferAttribute(interleaved, 3, 0));
        fallbackGeom.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(rawIndices, 4));
        fallbackGeom.setAttribute("skinWeight", new THREE.Float32BufferAttribute(rawWeights, 4));
        fallbackGeom.userData.automovieMorphLayout = layout;
        const fallbackPose: ISkinPose = createSkinPose({
          geometry: fallbackGeom,
          skeleton: makeSkeleton(),
          morphTargetInfluences: influences,
          bindMatrix: new THREE.Matrix4(),
          bindMatrixInverse: new THREE.Matrix4(),
          method,
        });

        evaluateSkinPose(packedPose);
        evaluateSkinPose(fallbackPose);
        for (let i: number = 0; i < packedPose.posed.length; ++i)
          assert.ok(
            Object.is(packedPose.posed[i], fallbackPose.posed[i]),
            `${method} sparse float ${i}: ${packedPose.posed[i]} vs ${fallbackPose.posed[i]}`,
          );
        assert.ok(Object.is(packedPose.radius, fallbackPose.radius));
        assert.ok(Object.is(packedPose.padding, fallbackPose.padding));
      } finally {
        layout.dispose();
      }
    }
  });
});
