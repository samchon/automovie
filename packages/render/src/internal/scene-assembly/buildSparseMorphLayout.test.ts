import { nclose } from "@automovie/config";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
  IAutoMoviePose,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderMorphUploadStats } from "../../scene/skeletal/IAutoMovieRenderMorphUploadStats";
import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { hasStockCameraBounds } from "../camera-inspection/hasStockCameraBounds";
import { hasStockPositions } from "../camera-inspection/hasStockPositions";
import { createVersionedGeometryReadings } from "../collision-inspection/createVersionedGeometryReadings";
import { drawsMorphTargets } from "../collision-inspection/drawsMorphTargets";
import { matchesStockDisplayShader } from "../displayed-geometry/matchesStockDisplayShader";
import { readDisplayedBox } from "../displayed-geometry/readDisplayedBox";
import { supportsStockDisplayedMaterial } from "../displayed-geometry/supportsStockDisplayedMaterial";
import { flattenRigidParts } from "../formation-instancing/flattenRigidParts";
import type { ISparseMorphUniforms } from "../skeletal-pose/ISparseMorphUniforms";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { SPARSE_MORPH_SENTINEL_TEXTURES } from "../skeletal-pose/SPARSE_MORPH_SENTINEL_TEXTURES";
import { SPARSE_MORPH_SHADER_KEY } from "../skeletal-pose/SPARSE_MORPH_SHADER_KEY";
import { applySparseMorphMaterial } from "../skeletal-pose/applySparseMorphMaterial";
import { applySparseMorphVertex } from "../skeletal-pose/applySparseMorphVertex";
import { createContactGeometry } from "../skeletal-pose/createContactGeometry";
import { evaluateSparseMorphNormal } from "../skeletal-pose/evaluateSparseMorphNormal";
import { evaluateSparseMorphPosition } from "../skeletal-pose/evaluateSparseMorphPosition";
import { isSparseMorphMaterialHook } from "../skeletal-pose/isSparseMorphMaterialHook";
import { readSparseMorphUniforms } from "../skeletal-pose/readSparseMorphUniforms";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import { bindSparseMorphTargets } from "./bindSparseMorphTargets";
import { buildGeometry } from "./buildGeometry";
import { buildSceneModel } from "./buildSceneModel";
import { buildSparseMorphLayout } from "./buildSparseMorphLayout";
import { isMorphRegionMesh } from "./isMorphRegionMesh";
import { prepareSceneModel } from "./prepareSceneModel";
import { readSparseMorphLayout } from "./readSparseMorphLayout";

const IDENTITY: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

describe("buildSparseMorphLayout", (): void => {
  test("packs CSR offsets, RGBA32F positions and optional RGBA16F normals with exact VRAM byte accounting", (): void => {
    // 100 vertices, 4 sparse targets where only target 1 supplies normal deltas.
    const targets: IAutoMovieMeshMorphTarget[] = [
      {
        name: "jaw",
        indices: new Uint32Array([2, 10, 40]),
        positions: new Float32Array([0.01, 0, 0, 0, 0.02, 0, 0, 0, -0.03]),
        normals: null,
      },
      {
        name: "lid",
        indices: new Uint32Array([10, 50]),
        positions: new Float32Array([0, -0.005, 0.012, 0.004, 0, 0]),
        normals: new Float32Array([0.25, -0.5, 0, 0, 0.125, 0]),
      },
      {
        name: "zeroed",
        indices: [10],
        positions: [0, 0, 0],
        normals: null,
      },
      {
        name: "cheek",
        indices: [10, 99],
        positions: [0.001, 0.002, 0.003, -0.004, 0, 0],
        normals: null,
      },
    ];
    const layout: ISparseMorphLayout = buildSparseMorphLayout(targets, 100);
    try {
      assert.deepEqual(layout.names, ["jaw", "lid", "zeroed", "cheek"]);
      assert.equal(layout.vertexCount, 100);
      assert.equal(layout.targetCount, 4);
      // 3 + 2 + 0 + 2 = 7 nonzero position entries; only 2 nonzero normal entries.
      assert.equal(layout.posEntryCount, 7);
      assert.equal(layout.normEntryCount, 2);
      assert.equal(layout.hasNormals, true);
      assert.equal(layout.textureCount, 4);

      // Closed-form dimensions:
      // offsets: 101 texels -> ceil(sqrt(101))=11, ceil(101/11)=10 -> 110 texels * 4 B = 440 B
      // posEntries: 7 texels -> ceil(sqrt(7))=3, ceil(7/3)=3 -> 9 texels * 16 B = 144 B
      // normEntries: 2 texels -> ceil(sqrt(2))=2, ceil(2/2)=1 -> 2 texels * 8 B = 16 B
      assert.equal(layout.posOffsetSize.x, 11);
      assert.equal(layout.posOffsetSize.y, 10);
      assert.equal(layout.posEntrySize.x, 3);
      assert.equal(layout.posEntrySize.y, 3);
      assert.equal(layout.normOffsetSize!.x, 11);
      assert.equal(layout.normOffsetSize!.y, 10);
      assert.equal(layout.normEntrySize!.x, 2);
      assert.equal(layout.normEntrySize!.y, 1);
      assert.equal(layout.bytes, 440 + 144 + 440 + 16);

      // Strict ascending target order at shared vertex 10: targets 0, 1, 3.
      const start10: number = layout.posOffsets[10]!;
      const end10: number = layout.posOffsets[11]!;
      assert.equal(end10 - start10, 3);
      assert.deepEqual(
        [
          layout.posEntries[start10 * 4 + 3]!,
          layout.posEntries[(start10 + 1) * 4 + 3]!,
          layout.posEntries[(start10 + 2) * 4 + 3]!,
        ],
        [0, 1, 3],
      );

      // Multi-target position blend matches Float32 additive accumulation within 1e-6 m.
      const weights: number[] = [0.75, 0.5, 1.0, 0.25];
      const out: THREE.Vector3 = evaluateSparseMorphPosition(
        layout,
        10,
        1.0,
        2.0,
        3.0,
        weights,
        new THREE.Vector3(),
      );
      const expectedX: number =
        1.0 + Math.fround(0) * 0.75 + Math.fround(0) * 0.5 + Math.fround(0.001) * 0.25;
      const expectedY: number =
        2.0 + Math.fround(0.02) * 0.75 + Math.fround(-0.005) * 0.5 + Math.fround(0.002) * 0.25;
      const expectedZ: number =
        3.0 + Math.fround(0) * 0.75 + Math.fround(0.012) * 0.5 + Math.fround(0.003) * 0.25;
      assert.ok(nclose(out.x, expectedX, 1e-7));
      assert.ok(nclose(out.y, expectedY, 1e-7));
      assert.ok(nclose(out.z, expectedZ, 1e-7));

      // Normal blend accumulates only target 1's dyadic Float16 delta.
      const nOut: THREE.Vector3 = evaluateSparseMorphNormal(
        layout,
        10,
        weights,
        new THREE.Vector3(0, 0, 1),
      ) as THREE.Vector3;
      assert.ok(nclose(nOut.x, 0.125, 1e-7));
      assert.ok(nclose(nOut.y, -0.25, 1e-7));
      assert.ok(nclose(nOut.z, 1, 1e-7));
    } finally {
      layout.dispose();
    }

    // Position-only targets allocate no normal textures at all.
    const posOnly: ISparseMorphLayout = buildSparseMorphLayout([targets[0]!], 100);
    try {
      assert.equal(posOnly.hasNormals, false);
      assert.equal(posOnly.textureCount, 2);
      assert.equal(posOnly.normOffsetTexture, null);
      assert.equal(posOnly.normEntryTexture, null);
      // 110*4 (offsets) + 4*16 (2x2 for 3 entries) = 440 + 64 = 504 B.
      assert.equal(posOnly.bytes, 504);
    } finally {
      posOnly.dispose();
    }
  });

  test("reduces VRAM over 10x vs Three dense RGBA32F expansion on a sparse multi-target region", (): void => {
    const vertexCount: number = 10000;
    const targetCount: number = 50;
    const targets: IAutoMovieMeshMorphTarget[] = [];
    for (let t: number = 0; t < targetCount; ++t) {
      const start: number = (t * 200) % vertexCount;
      const indices: Uint32Array = new Uint32Array(250);
      const positions: Float32Array = new Float32Array(250 * 3);
      for (let k: number = 0; k < 250; ++k) {
        indices[k] = (start + k) % vertexCount;
        positions[3 * k + 1] = 0.005;
      }
      targets.push({
        name: `t${t}`,
        indices,
        positions,
        normals: t < 5 ? positions : null,
      });
    }
    const layout: ISparseMorphLayout = buildSparseMorphLayout(targets, vertexCount);
    try {
      // Three.js dense RGBA32F with vertexDataCount=2 (since 5 targets have normals):
      // width = min(16384, 20000)=16384, height=2 -> 16384*2*16*50 = 26,214,400 B (~25 MiB).
      const threeDenseBytes: number = 16384 * 2 * 16 * targetCount;
      assert.ok(
        layout.bytes * 20 < threeDenseBytes,
        `expected >20x reduction, got sparse ${layout.bytes} B vs dense ${threeDenseBytes} B`,
      );
    } finally {
      layout.dispose();
    }
  });

  test("shares one patched material across multiple morph regions and instances, and disposes textures once with template geometry", (): void => {
    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 5, 0, 0, 6, 0, 0, 5, 1, 0],
      normals: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
      uvs: null,
      indices: [0, 1, 2, 3, 4, 5],
      targets: [
        { name: "left", indices: [0], positions: [0, 0, 0.25], normals: null },
        { name: "right", indices: [3], positions: [0, 0.5, 0], normals: [0.25, 0, 0] },
      ],
      skin: {
        method: "dual-quaternion",
        joints: ["hips"],
        boneIndices: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      },
    };
    const model: IAutoMovieModel = {
      id: "twin-morph",
      name: null,
      origin: "generated",
      asset: null,
      materials: [],
      body: null,
      parts: [
        {
          id: "skin",
          name: null,
          geometry: { type: "mesh", mesh },
          attachedBone: null,
          material: null,
          transform: null,
        },
      ],
      skeleton: {
        id: "rig",
        bones: [{ bone: "hips", parent: null, rest: IDENTITY, constraint: null }],
      },
    };

    const prepared = prepareSceneModel(model);
    const a = prepared.instantiate();
    const b = prepared.instantiate();
    try {
      const partA: PosedSkinnedMesh = a.model.parts.get("skin") as PosedSkinnedMesh;
      const partB: PosedSkinnedMesh = b.model.parts.get("skin") as PosedSkinnedMesh;
      const regionA: PosedSkinnedMesh = partA.children.find(isMorphRegionMesh)!;
      const regionB: PosedSkinnedMesh = partB.children.find(isMorphRegionMesh)!;
      assert.strictEqual(partA.material, regionA.material);
      assert.strictEqual(partA.material, partB.material);

      const layoutLeft: ISparseMorphLayout = readSparseMorphLayout(partA.geometry)!;
      const layoutRight: ISparseMorphLayout = readSparseMorphLayout(regionA.geometry)!;
      assert.equal(prepared.morphBytes, layoutLeft.bytes + layoutRight.bytes);
      assert.equal(a.model.object.userData.automovieMorphBytes, prepared.morphBytes);

      // Material compiles with sparse morph + dual quaternion patches and stock admission accepts it.
      const mat: THREE.Material = partA.material as THREE.Material;
      assert.equal(isSparseMorphMaterialHook(mat.onBeforeRender), true);
      assert.ok(mat.customProgramCacheKey().includes(SPARSE_MORPH_SHADER_KEY));
      assert.equal(supportsStockDisplayedMaterial(partA), true);
      assert.equal(supportsStockDisplayedMaterial(regionA), true);
      assert.equal(matchesStockDisplayShader(partA, mat), true);
      assert.equal(drawsMorphTargets(partA), true);

      const compiled = compileMaterialShaderSource(mat);
      assert.ok(compiled.vertexShader.includes("automovieMorphPosOffsets"));
      assert.ok(compiled.vertexShader.includes("automovieFetchMorphDelta"));
      assert.ok(compiled.vertexShader.includes("automovieMorphNormEntries"));
      assert.ok(compiled.vertexShader.includes("vec3 automovieMorphDelta = vec3( 0.0 );"));
      assert.ok(compiled.vertexShader.includes("transformed += automovieMorphDelta;"));
      assert.ok(compiled.vertexShader.includes("vec3 automovieMorphNormDelta = vec3( 0.0 );"));
      assert.ok(compiled.vertexShader.includes("objectNormal += automovieMorphNormDelta;"));

      // Consecutive onBeforeRender calls on the shared material switch textures and reset program state.
      let useProgramResets: number = 0;
      const fakeRenderer = {
        state: {
          useProgram: (program: WebGLProgram | null): boolean => {
            if (program === null) ++useProgramResets;
            return true;
          },
        },
      } as unknown as THREE.WebGLRenderer;
      const uniforms: ISparseMorphUniforms = readSparseMorphUniforms(mat)!;
      assert.ok(uniforms !== undefined);
      assert.equal(mat.userData.automovieSparseMorphUniforms, undefined);
      partA.morphTargetInfluences![0] = 0.5;
      regionB.morphTargetInfluences![0] = 0.75;

      mat.onBeforeRender(
        fakeRenderer,
        new THREE.Scene(),
        new THREE.Camera(),
        partA.geometry,
        partA,
        null as unknown as THREE.Group,
      );
      assert.strictEqual(uniforms.automovieMorphPosOffsets.value, layoutLeft.posOffsetTexture);
      assert.equal(uniforms.automovieMorphHasPos.value, 1);
      assert.equal(uniforms.automovieMorphHasNorm.value, 0);
      assert.equal(uniforms.automovieMorphInfluences.value[0], 0.5);

      mat.onBeforeRender(
        fakeRenderer,
        new THREE.Scene(),
        new THREE.Camera(),
        regionB.geometry,
        regionB,
        null as unknown as THREE.Group,
      );
      assert.strictEqual(uniforms.automovieMorphPosOffsets.value, layoutRight.posOffsetTexture);
      assert.equal(uniforms.automovieMorphHasPos.value, 1);
      assert.equal(uniforms.automovieMorphHasNorm.value, 1);
      assert.equal(uniforms.automovieMorphInfluences.value[0], 0.75);

      // Zero influences revert cleanly to 1x1 sentinels.
      partB.morphTargetInfluences![0] = 0;
      mat.onBeforeRender(
        fakeRenderer,
        new THREE.Scene(),
        new THREE.Camera(),
        partB.geometry,
        partB,
        null as unknown as THREE.Group,
      );
      assert.strictEqual(uniforms.automovieMorphPosOffsets.value, SPARSE_MORPH_SENTINEL_TEXTURES.offsets);
      assert.equal(uniforms.automovieMorphHasPos.value, 0);
      assert.equal(useProgramResets, 3);

      // Shadow material hook updates customDepthMaterial on onBeforeShadow.
      const depthMat: THREE.Material = partA.customDepthMaterial!;
      assert.ok(depthMat !== undefined);
      const depthUniforms: ISparseMorphUniforms = readSparseMorphUniforms(depthMat)!;
      assert.ok(depthUniforms !== undefined);
      partA.onBeforeShadow(
        fakeRenderer,
        partA as unknown as THREE.Scene,
        new THREE.Camera(),
        new THREE.Camera(),
        partA.geometry,
        depthMat,
        null as unknown as THREE.Group,
      );
      assert.strictEqual(depthUniforms.automovieMorphPosOffsets.value, layoutLeft.posOffsetTexture);
      assert.equal(depthUniforms.automovieMorphHasPos.value, 1);

      // Detached contact/applyShape clone inherits sparse layout without disposing template textures.
      let disposedTextures: number = 0;
      const origDispose: () => void = layoutLeft.posEntryTexture.dispose.bind(layoutLeft.posEntryTexture);
      layoutLeft.posEntryTexture.dispose = (): void => {
        ++disposedTextures;
        origDispose();
      };
      const detached: THREE.BufferGeometry = createContactGeometry(partA.geometry, true);
      assert.strictEqual(readSparseMorphLayout(detached), layoutLeft);
      detached.dispose();
      assert.equal(disposedTextures, 0);

      // applyShape on instance A preserves sparse morph evaluation on the reshaped rest positions.
      const shifted: number[] = mesh.positions.map((v: number, idx: number): number =>
        idx % 3 === 0 ? v + 0.1 : v,
      );
      a.applyShape({ positions: new Map([["skin", shifted]]) });
      const pose: IAutoMoviePose = { skeleton: "rig", root: null, joints: [] };
      a.applyPose(pose);
      partA.morphTargetInfluences![0] = 1;
      const reshaped: THREE.Vector3 = partA.getVertexPosition(0, new THREE.Vector3());
      assert.ok(nclose(reshaped.x, 0.1, 1e-6));
      assert.ok(nclose(reshaped.z, 0.25, 1e-6));

      // Disposing instances does not dispose template sparse morph textures; disposing prepared does once.
      a.dispose();
      b.dispose();
      assert.equal(disposedTextures, 0);
      prepared.dispose();
      assert.equal(disposedTextures, 1);
    } finally {
      if (!a.disposed) a.dispose();
      if (!b.disposed) b.dispose();
      if (!prepared.disposed) prepared.dispose(true);
    }
  });

  test("keeps CPU collision, camera, box and rigid-flattening guards consistent on sparse-morphed geometries", (): void => {
    const built = buildGeometry({
      type: "mesh",
      mesh: {
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
        normals: null,
        uvs: null,
        indices: [0, 1, 2],
        skin: null,
        targets: [{ name: "lift", indices: [0], positions: [0, 0, 0.5], normals: null }],
      },
    });
    assert.ok(built.success);
    const geo: THREE.BufferGeometry = built.value;
    const mat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    try {
      const plain: THREE.Mesh = new THREE.Mesh(geo, mat);
      bindSparseMorphTargets(plain);
      plain.morphTargetInfluences![0] = 0.5;
      const p: THREE.Vector3 = plain.getVertexPosition(0, new THREE.Vector3());
      assert.ok(nclose(p.z, 0.25, 1e-7));

      assert.equal(hasStockPositions(plain), false);
      assert.equal(drawsMorphTargets(plain), true);
      assert.equal(readDisplayedBox(geo), null);
      assert.equal(flattenRigidParts([plain], "test").success, false);

      const readings = createVersionedGeometryReadings();
      assert.ok(readings.readRigid!(geo) !== undefined);

      const skinGeo: THREE.BufferGeometry = geo;
      skinGeo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4));
      skinGeo.setAttribute("skinWeight", new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
      const skinned: PosedSkinnedMesh = new PosedSkinnedMesh(skinGeo, mat);
      assert.equal(hasStockCameraBounds(skinned), false);
      // Unpatched material is refused for a sparse-morphed skin; patched is admitted.
      assert.equal(matchesStockDisplayShader(skinned, mat), false);
      applySparseMorphMaterial(mat);
      assert.equal(matchesStockDisplayShader(skinned, mat), true);
    } finally {
      geo.dispose();
      mat.dispose();
    }
  });

  test("buildSceneModel records total sparse morph VRAM bytes on the root group", (): void => {
    const model: IAutoMovieModel = {
      id: "unskinned-morph",
      name: null,
      origin: "generated",
      asset: null,
      materials: [],
      body: null,
      parts: [
        {
          id: "patch",
          name: null,
          geometry: {
            type: "mesh",
            mesh: {
              positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
              normals: null,
              uvs: null,
              indices: [0, 1, 2],
              skin: null,
              targets: [
                { name: "raise", indices: [1], positions: [0, 0.25, 0], normals: null },
              ],
            },
          },
          attachedBone: null,
          material: null,
          transform: null,
        },
      ],
      skeleton: null,
    };
    const built = buildSceneModel(model);
    const mesh: THREE.Mesh = built.parts.get("patch") as THREE.Mesh;
    const layout: ISparseMorphLayout = readSparseMorphLayout(mesh.geometry)!;
    try {
      assert.equal(built.object.userData.automovieMorphBytes, layout.bytes);
      assert.ok(layout.bytes > 0);
      assert.equal(matchesStockDisplayShader(mesh, mesh.material as THREE.Material), true);
      assert.equal(supportsStockDisplayedMaterial(mesh), true);
      assert.equal(applySparseMorphVertex("#include <morphtarget_pars_vertex>\n#include <morphtarget_vertex>").includes("automovieMorphHasPos"), true);
    } finally {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
      mesh.customDepthMaterial?.dispose();
      mesh.customDistanceMaterial?.dispose();
    }
  });

  test("preserves expanded CSR sparse morph layouts on worn materials in buildSceneModel and prepareSceneModel", (): void => {
    const model: IAutoMovieModel = {
      id: "worn-morph-model",
      name: null,
      origin: "generated",
      asset: null,
      materials: [
        {
          id: "metal-wear",
          name: "metal-wear",
          baseColor: { r: 0.7, g: 0.7, b: 0.7, a: 1, hex: null },
          metallic: 0.2,
          roughness: 0.5,
          emissive: null,
          opacity: 1,
          baseColorTexture: null,
          wear: {
            seed: 7,
            edge: {
              color: { r: 0.9, g: 0.9, b: 0.9, a: null, hex: null },
              roughness: 0.85,
              width: 0.05,
              amount: 0.5,
            },
          },
        },
      ],
      body: null,
      parts: [
        {
          id: "panel",
          name: null,
          geometry: {
            type: "mesh",
            mesh: {
              positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0],
              normals: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
              uvs: null,
              indices: [0, 1, 2, 0, 3, 1],
              skin: null,
              targets: [
                {
                  name: "shift",
                  indices: [0, 2],
                  positions: [0, 0, 0.25, 0, 0.5, 0],
                  normals: null,
                },
              ],
            },
          },
          attachedBone: null,
          material: "metal-wear",
          transform: null,
        },
      ],
      skeleton: null,
    };

    const built = buildSceneModel(model);
    const prepared = prepareSceneModel(model);
    const inst = prepared.instantiate();
    try {
      const builtMesh: THREE.Mesh = built.parts.get("panel") as THREE.Mesh;
      const instMesh: THREE.Mesh = inst.model.parts.get("panel") as THREE.Mesh;
      const builtLayout: ISparseMorphLayout | undefined = readSparseMorphLayout(builtMesh.geometry);
      const instLayout: ISparseMorphLayout | undefined = readSparseMorphLayout(instMesh.geometry);
      assert.ok(builtLayout !== undefined);
      assert.ok(instLayout !== undefined);
      // 6 non-indexed corners -> 36 B offsets + 64 B pos entries = 100 B (exact match with measureRenderMorphs).
      assert.equal(builtLayout.vertexCount, 6);
      assert.equal(builtLayout.bytes, 100);
      assert.equal(instLayout.vertexCount, 6);
      assert.equal(instLayout.bytes, 100);
      assert.equal(built.object.userData.automovieMorphBytes, 100);
      assert.equal(prepared.morphBytes, 100);
      assert.ok(builtMesh.geometry.hasAttribute("wearList"));
      assert.ok(instMesh.geometry.hasAttribute("wearList"));
      assert.equal(builtMesh.morphTargetDictionary?.shift, 0);
      assert.equal(instMesh.morphTargetDictionary?.shift, 0);
      instMesh.morphTargetInfluences![0] = 1;
      const moved: THREE.Vector3 = instMesh.getVertexPosition(3, new THREE.Vector3());
      assert.ok(nclose(moved.z, 0.25, 1e-6));
    } finally {
      inst.dispose();
      prepared.dispose();
      const builtMesh: THREE.Mesh = built.parts.get("panel") as THREE.Mesh;
      builtMesh.geometry.dispose();
      (builtMesh.material as THREE.Material).dispose();
      builtMesh.customDepthMaterial?.dispose();
      builtMesh.customDistanceMaterial?.dispose();
    }
  });

  test("preserves material.clone()/toJSON() safety and non-skinned mesh.clone()/group.clone() sparse evaluation", (): void => {
    const built = buildGeometry({
      type: "mesh",
      mesh: {
        positions: [0, 1.7, 0, 1, 1.7, 0, 0, 2.7, 0],
        normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
        uvs: null,
        indices: [0, 1, 2],
        skin: null,
        targets: [
          { name: "lift", indices: [0], positions: [0, 0, 0.4], normals: null },
        ],
      },
    });
    assert.ok(built.success);
    const geo: THREE.BufferGeometry = built.value;
    const mat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    applySparseMorphMaterial(mat);
    const clonedMat: THREE.MeshStandardMaterial = mat.clone();
    try {
      // Material serialization succeeds cleanly without DataTexture/Float32Array in userData.
      const json: THREE.MaterialJSON = mat.toJSON();
      assert.equal(json.type, "MeshStandardMaterial");
      const serialized: string = JSON.stringify(json);
      assert.ok(serialized.includes('"type":"MeshStandardMaterial"'));
      assert.equal(mat.userData.automovieSparseMorphUniforms, undefined);
      assert.equal(clonedMat.userData.automovieSparseMorphUniforms, undefined);
      assert.equal(readSparseMorphUniforms(clonedMat), undefined);

      // Re-patching the cloned material allocates independent uniforms and compiles cleanly.
      applySparseMorphMaterial(clonedMat);
      const origUniforms: ISparseMorphUniforms = readSparseMorphUniforms(mat)!;
      const cloneUniforms: ISparseMorphUniforms =
        readSparseMorphUniforms(clonedMat)!;
      assert.ok(cloneUniforms !== undefined);
      assert.notStrictEqual(cloneUniforms, origUniforms);
      assert.ok(
        compileMaterialShaderSource(clonedMat).vertexShader.includes(
          "automovieMorphPosOffsets",
        ),
      );

      // Non-skinned mesh.clone() and group.clone(true) preserve sparse getVertexPosition and influences.
      const mesh: THREE.Mesh = new THREE.Mesh(geo, mat);
      bindSparseMorphTargets(mesh);
      mesh.morphTargetInfluences![0] = 0.5;
      const directClone: THREE.Mesh = mesh.clone();
      const parent: THREE.Group = new THREE.Group();
      parent.add(mesh);
      const clonedGroup: THREE.Group = parent.clone(true);
      const childClone: THREE.Mesh = clonedGroup.children[0] as THREE.Mesh;

      assert.equal(hasStockPositions(directClone), false);
      assert.equal(hasStockPositions(childClone), false);
      assert.equal(directClone.morphTargetDictionary?.lift, 0);
      assert.equal(childClone.morphTargetDictionary?.lift, 0);
      assert.ok(
        nclose(
          directClone.getVertexPosition(0, new THREE.Vector3()).z,
          0.2,
          1e-7,
        ),
      );
      assert.ok(
        nclose(
          childClone.getVertexPosition(0, new THREE.Vector3()).z,
          0.2,
          1e-7,
        ),
      );

      // Mutating clone influences does not alias the original mesh or each other.
      directClone.morphTargetInfluences![0] = 1.0;
      assert.ok(
        nclose(
          directClone.getVertexPosition(0, new THREE.Vector3()).z,
          0.4,
          1e-7,
        ),
      );
      assert.ok(
        nclose(mesh.getVertexPosition(0, new THREE.Vector3()).z, 0.2, 1e-7),
      );
      // Recursive clone of a clone stays sparse-capable.
      const grandClone: THREE.Mesh = directClone.clone();
      assert.ok(
        nclose(
          grandClone.getVertexPosition(0, new THREE.Vector3()).z,
          0.4,
          1e-7,
        ),
      );
    } finally {
      geo.dispose();
      mat.dispose();
      clonedMat.dispose();
    }
  });

  test("binds ShaderMaterial hook receiver dynamically on cloned materials and accumulates normal deltas locally", (): void => {
    const built = buildGeometry({
      type: "mesh",
      mesh: {
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
        normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
        uvs: null,
        indices: [0, 1, 2],
        skin: null,
        targets: [
          {
            name: "n0",
            indices: [0],
            positions: [0, 0, 0.01],
            normals: [0.25, -0.125, 0],
          },
          {
            name: "n1",
            indices: [0],
            positions: [0, 0, 0.02],
            normals: [-0.125, 0.375, 0.0625],
          },
        ],
      },
    });
    assert.ok(built.success);
    const geo: THREE.BufferGeometry = built.value;
    const shaderMat: THREE.ShaderMaterial = new THREE.ShaderMaterial({
      vertexShader: "void main() { gl_Position = vec4(0.0); }",
      fragmentShader: "void main() { gl_FragColor = vec4(1.0); }",
    });
    const receivedThis: THREE.Material[] = [];
    shaderMat.onBeforeRender = function (this: THREE.Material): void {
      receivedThis.push(this);
    };
    applySparseMorphMaterial(shaderMat);
    const clonedShader: THREE.ShaderMaterial = shaderMat.clone();
    clonedShader.onBeforeRender = shaderMat.onBeforeRender;
    shaderMat.uniformsNeedUpdate = false;
    clonedShader.uniformsNeedUpdate = false;
    try {
      const mesh: THREE.Mesh = new THREE.Mesh(geo, clonedShader);
      bindSparseMorphTargets(mesh);
      mesh.morphTargetInfluences![0] = 0.5;
      mesh.morphTargetInfluences![1] = 0.25;
      clonedShader.onBeforeRender(
        {} as THREE.WebGLRenderer,
        new THREE.Scene(),
        new THREE.Camera(),
        geo,
        mesh,
        null as unknown as THREE.Group,
      );
      assert.equal(clonedShader.uniformsNeedUpdate, true);
      assert.equal(shaderMat.uniformsNeedUpdate, false);
      assert.deepEqual(receivedThis, [clonedShader]);

      // Local-delta accumulation matches summing Float16 deltas before adding to base normal.
      const layout: ISparseMorphLayout = readSparseMorphLayout(geo)!;
      const out: THREE.Vector3 = new THREE.Vector3(0, 0, 1);
      evaluateSparseMorphNormal(layout, 0, [0.5, 0.25], out);
      const expectedDx: number = 0.5 * 0.25 + 0.25 * -0.125;
      const expectedDy: number = 0.5 * -0.125 + 0.25 * 0.375;
      const expectedDz: number = 0.25 * 0.0625;
      assert.equal(out.x, expectedDx);
      assert.equal(out.y, expectedDy);
      assert.equal(out.z, 1 + expectedDz);
    } finally {
      geo.dispose();
      shaderMat.dispose();
      clonedShader.dispose();
    }
  });

  test("reports exact per-texture morphUploadStats matching prepared.morphBytes on multi-piece models", (): void => {
    const model: IAutoMovieModel = {
      id: "multi-piece-morph-stats",
      name: null,
      origin: "generated",
      asset: null,
      materials: [],
      body: null,
      skeleton: null,
      parts: [
        {
          id: "pos-and-norm",
          name: null,
          geometry: {
            type: "mesh",
            mesh: {
              positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0],
              normals: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
              uvs: null,
              indices: [0, 1, 2, 1, 3, 2],
              skin: null,
              targets: [
                {
                  name: "smile",
                  indices: [0, 2],
                  positions: [0, 0.05, 0, 0.02, 0, 0],
                  normals: [0, 0.1, 0, -0.1, 0, 0],
                },
                {
                  name: "blink",
                  indices: [2],
                  positions: [0, -0.02, 0],
                  normals: null,
                },
              ],
            },
          },
          attachedBone: null,
          material: null,
          transform: null,
        },
        {
          id: "pos-only",
          name: null,
          geometry: {
            type: "mesh",
            mesh: {
              positions: [2, 0, 0, 3, 0, 0, 2, 1, 0],
              normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
              uvs: null,
              indices: [0, 1, 2],
              skin: null,
              targets: [
                {
                  name: "shift",
                  indices: [1],
                  positions: [0, 0, 0.2],
                  normals: null,
                },
              ],
            },
          },
          attachedBone: null,
          material: null,
          transform: null,
        },
        {
          id: "rigid-unmorphed",
          name: null,
          geometry: {
            type: "mesh",
            mesh: {
              positions: [4, 0, 0, 5, 0, 0, 4, 1, 0],
              normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
              uvs: null,
              indices: [0, 1, 2],
              skin: null,
            },
          },
          attachedBone: null,
          material: null,
          transform: null,
        },
      ],
    };

    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(model);
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    try {
      const stats: IAutoMovieRenderMorphUploadStats | undefined =
        prepared.morphUploadStats;
      assert.ok(stats !== undefined);

      const partA: THREE.Mesh = instance.model.parts.get(
        "pos-and-norm",
      ) as THREE.Mesh;
      const partB: THREE.Mesh = instance.model.parts.get(
        "pos-only",
      ) as THREE.Mesh;
      const layoutA: ISparseMorphLayout = readSparseMorphLayout(partA.geometry)!;
      const layoutB: ISparseMorphLayout = readSparseMorphLayout(partB.geometry)!;

      const expectedPosOffsetBytes: number =
        layoutA.posOffsetSize.x * layoutA.posOffsetSize.y * 4 +
        layoutB.posOffsetSize.x * layoutB.posOffsetSize.y * 4;
      const expectedPosEntryBytes: number =
        layoutA.posEntrySize.x * layoutA.posEntrySize.y * 16 +
        layoutB.posEntrySize.x * layoutB.posEntrySize.y * 16;
      const expectedNormOffsetBytes: number =
        layoutA.normOffsetSize!.x * layoutA.normOffsetSize!.y * 4;
      const expectedNormEntryBytes: number =
        layoutA.normEntrySize!.x * layoutA.normEntrySize!.y * 8;

      assert.equal(stats.pieceCount, 2);
      assert.equal(stats.vertexCount, layoutA.vertexCount + layoutB.vertexCount);
      assert.equal(stats.targetCount, layoutA.targetCount + layoutB.targetCount);
      assert.equal(stats.posEntryCount, 4);
      assert.equal(stats.normEntryCount, 2);
      assert.equal(stats.textureCount, 6);
      assert.equal(stats.posOffsetBytes, expectedPosOffsetBytes);
      assert.equal(stats.posEntryBytes, expectedPosEntryBytes);
      assert.equal(stats.normOffsetBytes, expectedNormOffsetBytes);
      assert.equal(stats.normEntryBytes, expectedNormEntryBytes);
      assert.equal(
        stats.posOffsetBytes +
          stats.posEntryBytes +
          stats.normOffsetBytes +
          stats.normEntryBytes,
        stats.totalBytes,
      );
      assert.equal(stats.totalBytes, prepared.morphBytes);
    } finally {
      instance.dispose();
      prepared.dispose();
    }
  });

  test("hoisted channel fast paths pack exact CSR entries across empty, position-only, normal-only and mixed targets", (): void => {
    const targets: readonly IAutoMovieMeshMorphTarget[] = [
      {
        name: "empty",
        indices: new Uint32Array([0, 1]),
        positions: new Float32Array([0, 0, 0, 0, 0, 0]),
        normals: new Float32Array([0, 0, 0, 0, 0, 0]),
      },
      {
        name: "posOnly",
        indices: new Uint32Array([0, 2]),
        positions: new Float32Array([0.1, 0, 0, 0, 0.2, 0]),
        normals: null,
      },
      {
        name: "normOnly",
        indices: new Uint32Array([1]),
        positions: new Float32Array([0, 0, 0]),
        normals: new Float32Array([0, 0.25, 0]),
      },
      {
        name: "mixed",
        indices: new Uint32Array([0, 1]),
        positions: new Float32Array([0, 0, 0.3, 0, 0, 0]),
        normals: new Float32Array([0.125, 0, 0, -0.25, 0, 0]),
      },
    ];
    const layout: ISparseMorphLayout = buildSparseMorphLayout(targets, 4);
    try {
      assert.equal(layout.posEntryCount, 3);
      assert.equal(layout.normEntryCount, 3);
      assert.equal(layout.hasNormals, true);

      const pos0: THREE.Vector3 = new THREE.Vector3(0, 0, 0);
      evaluateSparseMorphPosition(layout, 0, 0, 0, 0, [1, 1, 1, 1], pos0);
      assert.ok(nclose(pos0.x, 0.1, 1e-6));
      assert.ok(nclose(pos0.z, 0.3, 1e-6));

      const norm1: THREE.Vector3 = new THREE.Vector3(0, 0, 1);
      evaluateSparseMorphNormal(layout, 1, [1, 1, 1, 1], norm1);
      assert.ok(nclose(norm1.x, -0.25, 1e-4));
      assert.ok(nclose(norm1.y, 0.25, 1e-4));
      assert.ok(nclose(norm1.z, 1, 1e-4));
    } finally {
      layout.dispose();
    }
  });

  test("sums any number of targets on one region and hands their influences to the shader", (): void => {
    // Each of 40 vertices of a tube is moved by every fifth target of 1,000,
    // and by targets on both sides of the count a 16-bit float names exactly.
    for (const targetCount of [1000, 3000]) {
      const vertexCount: number = 40;
      let seed: number = 7;
      const random = (): number => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647 - 0.5;
      };
      const expected: Float64Array = new Float64Array(6 * vertexCount);
      const weights: number[] = [];
      const targets: IAutoMovieMeshMorphTarget[] = Array.from(
        { length: targetCount },
        (_: unknown, t: number): IAutoMovieMeshMorphTarget => {
          const weight: number = Math.fround(random());
          weights.push(weight);
          const indices: number[] = Array.from({ length: vertexCount / 5 }, (_v: unknown, i: number): number => 5 * i + (t % 5));
          const positions: Float32Array = Float32Array.from({ length: 3 * indices.length }, (): number => 0.01 * random());
          // A 16-bit float holds these normal steps exactly.
          const normals: Float32Array = Float32Array.from({ length: 3 * indices.length }, (): number => Math.round(64 * random()) / 64);
          indices.forEach((vertex: number, i: number): void => {
            for (let axis: number = 0; axis < 3; ++axis) {
              expected[6 * vertex + axis]! += weight * positions[3 * i + axis]!;
              expected[6 * vertex + 3 + axis]! += weight * normals[3 * i + axis]!;
            }
          });
          return { name: `t${t}`, indices, positions, normals };
        },
      );
      const layout: ISparseMorphLayout = buildSparseMorphLayout(targets, vertexCount);
      const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
      geometry.userData.automovieMorphLayout = layout;
      const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
      applySparseMorphMaterial(material);
      const uniforms: ISparseMorphUniforms = readSparseMorphUniforms(material)!;
      const mesh: THREE.Mesh = new THREE.Mesh(geometry, material);
      mesh.morphTargetInfluences = weights;
      function draw(maxTextureSize: number): void {
        material.onBeforeRender(
          { capabilities: { maxTextureSize }, state: { useProgram: (): boolean => true } } as unknown as THREE.WebGLRenderer,
          new THREE.Scene(), new THREE.Camera(), geometry, mesh, null as unknown as THREE.Group,
        );
      }
      try {
        for (let vertex: number = 0; vertex < vertexCount; ++vertex) {
          const moved: THREE.Vector3 = new THREE.Vector3();
          evaluateSparseMorphPosition(layout, vertex, 0, 0, 0, weights, moved);
          const turned: THREE.Vector3 = new THREE.Vector3();
          evaluateSparseMorphNormal(layout, vertex, weights, turned);
          for (let axis: number = 0; axis < 3; ++axis) {
            assert.ok(nclose(moved.getComponent(axis), expected[6 * vertex + axis]!, 1e-7));
            assert.ok(nclose(turned.getComponent(axis), expected[6 * vertex + 3 + axis]!, 1e-7));
          }
        }
        // A device with the least texture side WebGL2 allows takes the region.
        draw(2048);
        const table: THREE.DataTexture = uniforms.automovieMorphInfluenceTable.value;
        const size: THREE.Vector2 = uniforms.automovieMorphInfluenceTableSize.value;
        assert.ok(size.x * size.y >= targetCount && size.x <= 64);
        assert.deepEqual([...(table.image.data as Float32Array).subarray(0, targetCount)], weights);
        assert.equal(uniforms.automovieMorphNormByPattern.value, targetCount > 2049 ? 1 : 0);
        // Unchanged influences are not uploaded again.
        const version: number = table.version;
        draw(2048);
        assert.equal(table.version, version);
        weights[targetCount - 1] = 0.75;
        draw(2048);
        assert.ok(table.version > version);
        assert.throws((): void => draw(64), /this device allows 64/u);
        let freed: number = 0;
        table.addEventListener("dispose", (): void => { ++freed; });
        material.dispose();
        assert.equal(freed, 1);
      } finally {
        layout.dispose();
        geometry.dispose();
        material.dispose();
      }
    }
  });
});
