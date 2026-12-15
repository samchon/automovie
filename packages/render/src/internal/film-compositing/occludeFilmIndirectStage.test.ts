import type {
  IAutoMovieFilmShading,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderFilmIndirectRenderer } from "../../scene/lighting/IAutoMovieRenderFilmIndirectRenderer";
import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { SPARSE_MORPH_SHADER_KEY } from "../skeletal-pose/SPARSE_MORPH_SHADER_KEY";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { readSparseMorphUniforms } from "../skeletal-pose/readSparseMorphUniforms";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";
import { applyFilmIndirectPatch } from "./applyFilmIndirectPatch";
import { createFilmIndirectStage } from "./createFilmIndirectStage";
import { disposeFilmIndirectStage } from "./disposeFilmIndirectStage";
import { occludeFilmIndirectStage } from "./occludeFilmIndirectStage";

const IDENTITY: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

const OCCLUSION: IAutoMovieFilmShading.IOcclusion = {
  radius: 0.4,
};

function createFakeRenderer(
  onRender: (scene: THREE.Object3D) => void,
): IAutoMovieRenderFilmIndirectRenderer {
  let target: THREE.WebGLRenderTarget | null = null;
  let autoClear: boolean = true;
  return {
    toneMapping: THREE.NoToneMapping,
    toneMappingExposure: 1,
    shadowMap: { autoUpdate: true },
    get autoClear(): boolean {
      return autoClear;
    },
    set autoClear(value: boolean) {
      autoClear = value;
    },
    getRenderTarget: (): THREE.WebGLRenderTarget | null => target,
    setRenderTarget: (next: THREE.WebGLRenderTarget | null): void => {
      target = next;
    },
    render: (scene: THREE.Object3D): void => {
      onRender(scene);
    },
  };
}

describe("occludeFilmIndirectStage", (): void => {
  test("retains group visibility and independently restores borrowed mask maps after a failed draw", (): void => {
    const stage = createFilmIndirectStage();
    const a = new THREE.MeshStandardMaterial({ alphaTest: 0.5, opacity: 0.75, map: new THREE.Texture() });
    const b = new THREE.MeshStandardMaterial({ alphaTest: 0.25, opacity: 0.25 });
    const hidden = new THREE.MeshStandardMaterial({ visible: false });
    const materials = [a, b, hidden];
    const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), materials);
    const scene = new THREE.Scene();
    scene.add(mesh);
    const backdrop = new THREE.Color(0x112233);
    scene.background = backdrop;
    scene.overrideMaterial = a;
    const target = new THREE.WebGLRenderTarget();
    const renderer = createFakeRenderer((): void => {
      assert.ok(Array.isArray(mesh.material));
      const first = mesh.material[0]!;
      assert.ok(first instanceof THREE.MeshNormalMaterial);
      assert.notEqual(first, mesh.material[1]);
      assert.equal(first.opacity, 0.75);
      assert.equal(first.alphaTest, 0.5);
      assert.equal(mesh.material[1]!.opacity, 0.25);
      assert.equal(mesh.material[2]!.visible, false);
      assert.equal(Reflect.get(first, "map"), a.map);
      const source = compileMaterialShaderSource(first, THREE.ShaderLib.normal);
      assert.ok(source.fragmentShader.includes("#include <alphatest_fragment>"));
      throw new Error("interrupt");
    });
    renderer.setRenderTarget(target);
    renderer.autoClear = false;
    try {
      assert.throws(() => occludeFilmIndirectStage(stage, renderer, scene, new THREE.PerspectiveCamera(),
        OCCLUSION, { width: 16, height: 16, sample: 0 }), /interrupt/);
      assert.equal(scene.background, backdrop);
      assert.equal(renderer.getRenderTarget(), target);
      assert.equal(renderer.autoClear, false);
      assert.equal(scene.overrideMaterial, a);
      assert.equal(mesh.material, materials);
    } finally {
      disposeFilmIndirectStage(stage);
      target.dispose();
      mesh.geometry.dispose();
      a.map?.dispose();
      for (const material of materials) material.dispose();
    }
  });

  test("uses stage.normal overrideMaterial on plain scenes and swaps cached vertex-matched normal variants for sparse-morphed 8-slot DQ skins", (): void => {
    const stage: IFilmIndirectStage = createFilmIndirectStage();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 10);
    camera.updateProjectionMatrix();
    const plainGeo: THREE.BoxGeometry = new THREE.BoxGeometry(1, 1, 1);
    const plainMatA: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const plainMatB: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const plainMesh: THREE.Mesh = new THREE.Mesh(plainGeo, [plainMatA, plainMatB]);

    const plainScene: THREE.Scene = new THREE.Scene();
    plainScene.add(plainMesh);

    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
      uvs: null,
      indices: [0, 1, 2],
      targets: [
        {
          name: "brow",
          indices: [0],
          positions: [0, 0.05, 0.02],
          normals: [0.125, 0, 0],
        },
      ],
      skin: {
        method: "dual-quaternion",
        influences: 8,
        joints: ["hips"],
        boneIndices: new Uint16Array(3 * 8),
        weights: Float32Array.from({ length: 3 * 8 }, (_: unknown, i: number): number =>
          i % 8 === 0 ? 1 : 0,
        ),
      },
    };
    const model: IAutoMovieModel = {
      id: "hero-actor",
      name: null,
      origin: "generated",
      asset: null,
      materials: [],
      body: null,
      parts: [
        {
          id: "body",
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
    const instance = prepared.instantiate();
    try {
      // Plain scene fast-paths through scene.overrideMaterial = stage.normal.
      let seenPlainOverride: THREE.Material | null = null;
      const plainRenderer: IAutoMovieRenderFilmIndirectRenderer =
        createFakeRenderer((rendered: THREE.Object3D): void => {
          if (rendered === plainScene) seenPlainOverride = plainScene.overrideMaterial;
        });
      occludeFilmIndirectStage(stage, plainRenderer, plainScene, camera, OCCLUSION, {
        width: 16,
        height: 16,
        sample: 0,
      });
      assert.strictEqual(seenPlainOverride, stage.normal);
      assert.equal(stage.normalVariants.size, 0);

      // Mixed scene with plain multi-material mesh + sparse-morphed 8-slot DQ skin.
      const mixedScene: THREE.Scene = new THREE.Scene();
      mixedScene.add(plainMesh);
      mixedScene.add(instance.model.object);
      const body: PosedSkinnedMesh = instance.model.parts.get("body") as PosedSkinnedMesh;
      const originalBodyMaterial: THREE.Material | THREE.Material[] = body.material;

      const observedBodyMaterials: THREE.Material[] = [];
      let observedPlainMaterial: THREE.Material | THREE.Material[] | null = null;
      let observedOverride: THREE.Material | null = stage.normal;
      const mixedRenderer: IAutoMovieRenderFilmIndirectRenderer =
        createFakeRenderer((rendered: THREE.Object3D): void => {
          if (rendered !== mixedScene) return;
          observedOverride = mixedScene.overrideMaterial;
          observedPlainMaterial = plainMesh.material;
          observedBodyMaterials.push(body.material as THREE.Material);
        });

      occludeFilmIndirectStage(stage, mixedRenderer, mixedScene, camera, OCCLUSION, {
        width: 16,
        height: 16,
        sample: 0,
      });
      occludeFilmIndirectStage(stage, mixedRenderer, mixedScene, camera, OCCLUSION, {
        width: 16,
        height: 16,
        sample: 1,
      });

      assert.equal(observedOverride, null);
      assert.deepStrictEqual(observedPlainMaterial, [stage.normal, stage.normal]);
      assert.equal(observedBodyMaterials.length, 2);
      // Cached variant is reused across consecutive frames without reallocating.
      assert.strictEqual(observedBodyMaterials[0], observedBodyMaterials[1]);
      const variant: THREE.MeshNormalMaterial =
        observedBodyMaterials[0] as THREE.MeshNormalMaterial;
      assert.ok(variant instanceof THREE.MeshNormalMaterial);
      assert.equal(variant.side, THREE.DoubleSide);
      assert.equal(variant.defines?.AUTOMOVIE_SKINNING_8, 1);
      assert.ok(readSparseMorphUniforms(variant) !== undefined);
      const patchKeys: string[] = readMaterialShaderPatches(variant).map(
        (patch: IAutoMovieRenderMaterialShaderPatch): string => patch.key,
      );
      assert.ok(patchKeys.includes(SPARSE_MORPH_SHADER_KEY));
      const compiled = compileMaterialShaderSource(variant);
      assert.ok(compiled.vertexShader.includes("automovieMorphPosOffsets"));
      assert.ok(compiled.vertexShader.includes("automovieMorphNormEntries"));
      assert.ok(compiled.vertexShader.includes("automovieBlendDualQuaternion8("));

      // Original materials (including multi-material array) are restored after prepass.
      assert.strictEqual(body.material, originalBodyMaterial);
      assert.deepEqual(plainMesh.material, [plainMatA, plainMatB]);

      // Render failure still restores every swapped material cleanly.
      const failingRenderer: IAutoMovieRenderFilmIndirectRenderer =
        createFakeRenderer((rendered: THREE.Object3D): void => {
          if (rendered === mixedScene) throw new Error("gpu draw failed");
        });
      assert.throws(
        (): void => {
          occludeFilmIndirectStage(
            stage,
            failingRenderer,
            mixedScene,
            camera,
            OCCLUSION,
            { width: 16, height: 16, sample: 2 },
          );
        },
        /gpu draw failed/,
      );
      assert.strictEqual(body.material, originalBodyMaterial);
      assert.deepEqual(plainMesh.material, [plainMatA, plainMatB]);

      // Disposal retires every cached variant exactly once.
      let variantDisposes: number = 0;
      variant.addEventListener("dispose", (): void => {
        ++variantDisposes;
      });
      disposeFilmIndirectStage(stage);
      assert.equal(variantDisposes, 1);
      assert.equal(stage.normalVariants.size, 0);
    } finally {
      disposeFilmIndirectStage(stage);
      instance.dispose();
      prepared.dispose();
      plainGeo.dispose();
      plainMatA.dispose();
      plainMatB.dispose();
    }
  });

  test("applyFilmIndirectPatch patches a cloned lit material cleanly", (): void => {
    const stage: IFilmIndirectStage = createFilmIndirectStage();
    const original: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    try {
      assert.equal(applyFilmIndirectPatch(original, stage.uniforms), true);
      const cloned: THREE.MeshStandardMaterial = original.clone();
      try {
        assert.equal(readMaterialShaderPatches(cloned).length, 0);
        assert.equal(applyFilmIndirectPatch(cloned, stage.uniforms), true);
        assert.ok(
          readMaterialShaderPatches(cloned).some(
            (patch: IAutoMovieRenderMaterialShaderPatch): boolean =>
              patch.key === "automovie-film-indirect",
          ),
        );
      } finally {
        cloned.dispose();
      }
    } finally {
      original.dispose();
      disposeFilmIndirectStage(stage);
    }
  });
});
