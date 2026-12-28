import type {
  IAutoMovieFilmShading,
  IAutoMovieMesh,
  IAutoMovieModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test, vi } from "vitest";

import type { IAutoMovieRenderFilmIndirectRenderer } from "../../scene/lighting/IAutoMovieRenderFilmIndirectRenderer";
import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import { bindFormationClip } from "../formation-instancing/bindFormationClip";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { SPARSE_MORPH_SHADER_KEY } from "../skeletal-pose/SPARSE_MORPH_SHADER_KEY";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { readSparseMorphUniforms } from "../skeletal-pose/readSparseMorphUniforms";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import { drawShadowMaps } from "../test/render/drawShadowMaps";
import { FILM_OCCLUSION_SHADERS } from "./FILM_OCCLUSION_SHADERS";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { applyFilmIndirectPatch } from "./applyFilmIndirectPatch";
import { createFilmIndirectStage } from "./createFilmIndirectStage";
import { disposeFilmIndirectStage } from "./disposeFilmIndirectStage";
import { drawFilmIndirectStage } from "./drawFilmIndirectStage";
import { occludeFilmIndirectStage } from "./occludeFilmIndirectStage";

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
  test("draws the shadow maps for the picture alone, and leaves those asked for to it", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const lamp: THREE.SpotLight = new THREE.SpotLight();
    lamp.castShadow = true;
    scene.add(lamp);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    const raster = { seconds: 1, optics: false, width: 16, height: 16, sample: 0 };
    function count(policy: { autoUpdate: boolean; needsUpdate?: boolean }, shading: IAutoMovieFilmShading): number[] {
      const stage: IFilmIndirectStage = createFilmIndirectStage();
      const maps: Map<THREE.LightShadow, number> = new Map();
      let passes: number = 0;
      const renderer: IAutoMovieRenderFilmIndirectRenderer = createFakeRenderer((root: THREE.Object3D): void => {
        if (root !== scene) return;
        ++passes;
        drawShadowMaps(renderer.shadowMap, scene, camera, maps);
      });
      Object.assign(renderer.shadowMap, policy);
      try {
        drawFilmIndirectStage(stage, { renderer, scene, camera, shading, ...raster }, (): void => {
          assert.equal(maps.size, 0);
          renderer.render(scene, camera);
        });
        assert.equal(renderer.shadowMap.autoUpdate, policy.autoUpdate);
      } finally {
        disposeFilmIndirectStage(stage);
      }
      return [passes, maps.get(lamp.shadow) ?? 0];
    }
    assert.deepEqual(count({ autoUpdate: true }, {}), [1, 1]);
    assert.deepEqual(count({ autoUpdate: true }, { occlusion: OCCLUSION }), [2, 1]);
    assert.deepEqual(count({ autoUpdate: false, needsUpdate: true }, { occlusion: OCCLUSION }), [2, 1]);
    assert.deepEqual(count({ autoUpdate: false }, { occlusion: OCCLUSION }), [2, 0]);
  });

  test("searches one texel of each output pixel, another one in each sample of a picture", (): void => {
    const stage: IFilmIndirectStage = createFilmIndirectStage();
    const scene: THREE.Scene = new THREE.Scene();
    const searched: number[][] = [];
    const renderer: IAutoMovieRenderFilmIndirectRenderer = createFakeRenderer((): void => {
      if (renderer.getRenderTarget() !== stage.targets!.raw) return;
      const { uBlock, uCell } = stage.occlusion.uniforms;
      searched.push([stage.targets!.raw.width, uBlock!.value, ...uCell!.value.toArray()]);
    });
    const raster = { width: 16, height: 16, samples: 5 };
    try {
      for (let sample: number = 0; sample < 5; ++sample)
        occludeFilmIndirectStage(stage, renderer, scene, new THREE.PerspectiveCamera(), OCCLUSION, { ...raster, sample, supersample: 2 });
      occludeFilmIndirectStage(stage, renderer, scene, new THREE.PerspectiveCamera(), OCCLUSION, { ...raster, sample: 1 });
    } finally {
      disposeFilmIndirectStage(stage);
    }
    assert.deepEqual(searched, [[8, 2, 0, 0], [8, 2, 1, 0], [8, 2, 0, 1], [8, 2, 1, 1], [8, 2, 0, 0], [16, 1, 0, 0]]);
  });

  test("preserves both destination failures and the interrupted draw while restoring clear policy", (): void => {
    const stage: IFilmIndirectStage = createFilmIndirectStage();
    const scene: THREE.Scene = new THREE.Scene();
    const background: THREE.Color = new THREE.Color(0x224466);
    scene.background = background;
    const target: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget();
    const primary: Error = new Error("interrupted prepass");
    const first: Error = new Error("prepass destination unavailable");
    const second: Error = new Error("beauty destination unavailable");
    const renderer: IAutoMovieRenderFilmIndirectRenderer = createFakeRenderer((): void => { throw primary; });
    const set: IAutoMovieRenderFilmIndirectRenderer["setRenderTarget"] = renderer.setRenderTarget;
    set(target);
    renderer.autoClear = false;
    let attempts: number = 0;
    renderer.setRenderTarget = (next: THREE.WebGLRenderTarget | null): void => {
      if (next === target) throw ++attempts === 1 ? first : second;
      set(next);
    };
    try {
      assert.throws((): void => drawFilmIndirectStage(stage, {
        scene, renderer, camera: new THREE.PerspectiveCamera(), shading: { occlusion: OCCLUSION },
        seconds: 1, optics: false, width: 16, height: 16, sample: 0,
      }, (): never => assert.fail("beauty was submitted")), (error: unknown): boolean => {
        assert.ok(error instanceof AggregateError);
        const prepass: unknown = error.errors[0];
        assert.ok(prepass instanceof AggregateError);
        assert.equal(prepass.errors[0], primary);
        assert.equal(prepass.errors[1], first);
        assert.equal(error.errors[1], second);
        return true;
      });
      assert.equal(attempts, 2);
      assert.equal(renderer.autoClear, false);
      assert.equal(scene.background, background);
      assert.equal(stage.uniforms.uFilmOcclusionOn!.value, 0);
      assert.equal(stage.uniforms.uFilmProbesOn!.value, 0);
    } finally {
      disposeFilmIndirectStage(stage);
      target.dispose();
    }
  });

  test("reuses compatible masks between layers without sharing bindings within a draw", (): void => {
    const stage: IFilmIndirectStage = createFilmIndirectStage();
    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.Camera = new THREE.PerspectiveCamera();
    const geometry: THREE.PlaneGeometry = new THREE.PlaneGeometry();
    const sources: THREE.MeshStandardMaterial[] = [0.25, 0.75].map(
      (opacity: number): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({
        alphaTest: 0.5, opacity, map: new THREE.Texture(),
      }),
    );
    const cards: THREE.Mesh[] = sources.map(
      (source: THREE.MeshStandardMaterial): THREE.Mesh => new THREE.Mesh(geometry, source),
    );
    const seen: Set<THREE.Material> = new Set();
    let disposed: number = 0;
    const renderer: IAutoMovieRenderFilmIndirectRenderer = createFakeRenderer(
      (root: THREE.Object3D): void => {
        if (root !== scene) return;
        for (const [index, card] of cards.entries()) {
          if (card.parent !== scene) continue;
          const variant: THREE.Material | THREE.Material[] = card.material;
          assert.ok(variant instanceof THREE.MeshNormalMaterial);
          if (sources[index]!.alphaTest > 0) {
            assert.equal(variant.opacity, sources[index]!.opacity);
            assert.equal(Reflect.get(variant, "map"), sources[index]!.map);
          }
          if (!seen.has(variant)) {
            seen.add(variant);
            variant.addEventListener("dispose", (): void => { ++disposed; });
          }
        }
        if (scene.children.length === 2) assert.notEqual(cards[0]!.material, cards[1]!.material);
      },
    );
    function draw(...indices: number[]): void {
      drawSample(0, ...indices);
    }
    function drawSample(sample: number, ...indices: number[]): void {
      scene.clear();
      for (const index of indices) scene.add(cards[index]!);
      occludeFilmIndirectStage(stage, renderer, scene, camera, OCCLUSION,
        { width: 16, height: 16, sample });
    }
    try {
      for (let frame: number = 0; frame < 3; ++frame) {
        draw(0);
        draw(1);
      }
      assert.equal(seen.size, 1);
      assert.equal(disposed, 0);
      draw(0, 1);
      draw(1, 0);
      assert.equal(seen.size, 2);
      draw(1);
      draw(0, 1);
      draw(1);
      assert.equal(seen.size, 2);
      assert.equal(disposed, 0);
      draw();
      assert.equal(disposed, 1);
      draw();
      assert.equal(disposed, 2);
      assert.equal(stage.normalVariants.size, 0);
      const matrices: Float32Array = new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0]);
      const texture: THREE.DataTexture = new THREE.DataTexture(
        matrices, 1, 3, THREE.RGBAFormat, THREE.FloatType,
      );
      const take: IAutoMovieRenderFormationClip["active"] = {
        motion: "walk", samples: 1, once: false, strideMeters: 1, periodSeconds: 1, matrices, texture,
      };
      const cycles: IAutoMovieRenderFormationClip[] = cards.map(() => ({
        names: ["card"], active: take, fallback: take, takes: new Map([["walk", take]]),
        uniforms: {
          automovieCycleTexture: { value: texture }, automovieCycleSamples: { value: 1 }, automovieCycleOnce: { value: 0 },
          automovieCycleRows: { value: 3 }, automovieCycleAdvance: { value: 0 }, automovieCycleTurn: { value: 0 },
        },
      }));
      try {
        for (const [index, card] of cards.entries())
          bindFormationClip(card, cycles[index]!);
        draw(0, 1);
        draw(1, 0);
        assert.equal(seen.size, 4);
        assert.equal(disposed, 2);
        draw();
        draw();
        assert.equal(disposed, 4);
        // A fresh cycle enters the cache before the next mesh fails to bind.
        const failure: Error = new Error("unreadable cutoff");
        cards[1]!.material = new Proxy(sources[1]!, {
          get(source: THREE.MeshStandardMaterial, key: string | symbol): unknown {
            if (key === "alphaTest") throw failure;
            return Reflect.get(source, key);
          },
        });
        for (const cycle of cycles) {
          bindFormationClip(cards[0]!, cycle);
          assert.throws((): void => draw(0, 1), (error: unknown): boolean => error === failure);
          assert.equal(stage.normalVariants.size, 0);
        }
        cards[1]!.material = sources[1]!;
        draw(0, 1);
        assert.equal(seen.size, 6);
        draw();
        draw();
        assert.equal(disposed, 6);
        // Even unmasked geometry needs a separate program binding per cycle.
        bindFormationClip(cards[0]!, cycles[0]!);
        for (const source of sources) source.alphaTest = 0;
        for (let frame: number = 0; frame < 3; ++frame)
          for (const index of [0, 1])
            for (let sample: number = 0; sample < 3; ++sample) drawSample(sample, index);
        assert.equal(seen.size, 8);
        assert.equal(disposed, 6);
        draw();
        draw();
        assert.equal(disposed, 8);
      } finally {
        texture.dispose();
      }
    } finally {
      disposeFilmIndirectStage(stage);
      geometry.dispose();
      for (const source of sources) {
        source.map?.dispose();
        source.dispose();
      }
    }
  });

  test("bounds transition variants across shutter samples and interrupted preparations", (): void => {
    const stage: IFilmIndirectStage = createFilmIndirectStage();
    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.Camera = new THREE.PerspectiveCamera();
    const geometry: THREE.PlaneGeometry = new THREE.PlaneGeometry();
    const a: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ alphaTest: 0.5 });
    const b: THREE.MeshStandardMaterial = a.clone();
    const map: THREE.Texture = new THREE.Texture();
    const c: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ alphaTest: 0.5, map });
    const mesh: THREE.Mesh = new THREE.Mesh(geometry, a);
    scene.add(mesh);
    const seen: Set<THREE.Material> = new Set();
    let disposed: number = 0;
    const renderer: IAutoMovieRenderFilmIndirectRenderer = createFakeRenderer(
      (root: THREE.Object3D): void => {
        if (root !== scene) return;
        assert.ok(Array.isArray(mesh.material));
        for (const variant of mesh.material) {
          assert.ok(variant instanceof THREE.MeshNormalMaterial);
          if (seen.has(variant)) continue;
          seen.add(variant);
          variant.addEventListener("dispose", (): void => { ++disposed; });
        }
      },
    );
    function draw(sample: number, ...materials: THREE.Material[]): void {
      mesh.material = materials;
      occludeFilmIndirectStage(stage, renderer, scene, camera, OCCLUSION,
        { width: 16, height: 16, sample });
      assert.equal(mesh.material, materials);
    }
    try {
      for (let frame: number = 0; frame < 3; ++frame) {
        for (let sample: number = 0; sample < 3; ++sample) draw(sample, a, b);
        for (let sample: number = 0; sample < 3; ++sample) draw(sample, a);
      }
      assert.equal(seen.size, 2);
      assert.equal(disposed, 0);
      // Same width, different layout. Then shrink the set within the shutter.
      draw(3, c);
      assert.equal(seen.size, 3);
      assert.equal(disposed, 1);
      draw(4);
      assert.equal(disposed, 2);
      const error: Error = new Error("failed shutter sample");
      const broken: THREE.Material = new Proxy(b, {
        get(source: THREE.Material, key: string | symbol): unknown {
          if (key === "alphaTest") throw error;
          return Reflect.get(source, key);
        },
      });
      assert.throws((): void => draw(5, c, broken), (caught: unknown): boolean => caught === error);
      assert.equal(disposed, 3);
      assert.equal(stage.normalVariants.size, 0);
      assert.equal(stage.lastNormalVariants.size, 0);
      draw(0, a, b);
      draw(1, a);
      draw(2, a);
      assert.equal(seen.size, 5);
    } finally {
      disposeFilmIndirectStage(stage);
      for (const resource of [geometry, a, b, c, map]) resource.dispose();
    }
    assert.equal(disposed, 5);
  });

  test("keeps incompatible mask programs apart in separate draws of the same slot", (): void => {
    const stage: IFilmIndirectStage = createFilmIndirectStage();
    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.Camera = new THREE.PerspectiveCamera();
    const geometry: THREE.PlaneGeometry = new THREE.PlaneGeometry();
    const source: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ alphaTest: 0.5 });
    const card: THREE.Mesh = new THREE.Mesh(geometry, source);
    scene.add(card);
    const map: THREE.Texture = new THREE.Texture();
    const uv1: THREE.Texture = new THREE.Texture();
    uv1.channel = 1;
    // No video frame is sampled by the recording renderer.
    const video: THREE.VideoTexture = new THREE.VideoTexture({} as HTMLVideoElement);
    const submitted: THREE.MeshNormalMaterial[] = [];
    const renderer: IAutoMovieRenderFilmIndirectRenderer = createFakeRenderer(
      (root: THREE.Object3D): void => {
        if (root !== scene) return;
        const variant: THREE.Material | THREE.Material[] = card.material;
        assert.ok(variant instanceof THREE.MeshNormalMaterial);
        assert.equal(Reflect.get(variant, "map"), source.map);
        assert.equal(Reflect.get(variant, "alphaMap"), source.alphaMap);
        assert.equal(variant.vertexColors, source.vertexColors);
        submitted.push(variant);
      },
    );
    function draw(): THREE.MeshNormalMaterial {
      const count: number = submitted.length;
      occludeFilmIndirectStage(stage, renderer, scene, camera, OCCLUSION,
        { width: 16, height: 16, sample: 0 });
      assert.equal(submitted.length, count + 1);
      return submitted[count]!;
    }
    try {
      const constant: THREE.MeshNormalMaterial = draw();
      source.map = map;
      const base: THREE.MeshNormalMaterial = draw();
      assert.notEqual(base, constant);
      source.map = uv1;
      assert.notEqual(draw(), base);
      source.map = map;
      assert.equal(draw(), base);
      source.alphaMap = map;
      const alpha: THREE.MeshNormalMaterial = draw();
      assert.notEqual(alpha, base);
      source.alphaMap = uv1;
      assert.notEqual(draw(), alpha);
      source.alphaMap = null;
      const plain: THREE.MeshNormalMaterial = draw();
      source.vertexColors = true;
      assert.notEqual(draw(), plain);
      source.vertexColors = false;
      assert.equal(draw(), plain);
      source.map = video;
      video.colorSpace = THREE.SRGBColorSpace;
      const decoded: THREE.MeshNormalMaterial = draw();
      assert.notEqual(decoded, plain);
      video.colorSpace = THREE.LinearSRGBColorSpace;
      assert.notEqual(draw(), decoded);
      video.colorSpace = THREE.SRGBColorSpace;
      assert.equal(draw(), decoded);
    } finally {
      disposeFilmIndirectStage(stage);
      for (const resource of [geometry, source, map, uv1, video]) resource.dispose();
    }
  });

  test("shares a mask within a draw and separates channel and alpha map layouts", (): void => {
    const stage: IFilmIndirectStage = createFilmIndirectStage();
    const scene: THREE.Scene = new THREE.Scene();
    const geometry: THREE.PlaneGeometry = new THREE.PlaneGeometry();
    const map: THREE.Texture = new THREE.Texture();
    const second: THREE.Texture = new THREE.Texture();
    second.channel = 1;
    const base: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ alphaTest: 0.5, map });
    const uv: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ alphaTest: 0.5, map: second });
    const alpha: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ alphaTest: 0.5, map, alphaMap: second });
    const cards: THREE.Mesh[] = [base, base, uv, alpha].map(
      (material: THREE.Material): THREE.Mesh => new THREE.Mesh(geometry, material),
    );
    const seen: Set<THREE.Material> = new Set();
    const renderer: IAutoMovieRenderFilmIndirectRenderer = createFakeRenderer(
      (root: THREE.Object3D): void => {
        if (root !== scene) return;
        assert.equal(cards[0]!.material, cards[1]!.material);
        assert.equal(Reflect.get(cards[2]!.material, "map"), second);
        assert.equal(Reflect.get(cards[3]!.material, "alphaMap"), second);
        for (const card of cards) {
          assert.ok(card.material instanceof THREE.MeshNormalMaterial);
          seen.add(card.material);
        }
        assert.equal(seen.size, 3);
      },
    );
    try {
      for (const order of [cards, [...cards].reverse()]) {
        scene.clear();
        scene.add(...order);
        occludeFilmIndirectStage(stage, renderer, scene, new THREE.PerspectiveCamera(),
          OCCLUSION, { width: 16, height: 16, sample: 0 });
      }
      assert.equal(seen.size, 3);
    } finally {
      disposeFilmIndirectStage(stage);
      for (const resource of [geometry, base, uv, alpha, map, second]) resource.dispose();
    }
  });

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

  test("leaves out blended surfaces that write no depth and puts every material back", (): void => {
    const stage: IFilmIndirectStage = createFilmIndirectStage();
    const scene: THREE.Scene = new THREE.Scene();
    const geometry: THREE.BoxGeometry = new THREE.BoxGeometry();
    const solid: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const blended: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false });
    const pane: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ transparent: true });
    const wall: THREE.Mesh = new THREE.Mesh(geometry, solid);
    const sheet: THREE.Mesh = new THREE.Mesh(geometry, blended);
    const both: THREE.Mesh = new THREE.Mesh(geometry, [solid, blended, pane]);
    const materials: (THREE.Material | THREE.Material[])[] = [wall, sheet, both].map(({ material }) => material);
    scene.add(wall, sheet, both);
    let draws: number = 0;
    const renderer: IAutoMovieRenderFilmIndirectRenderer = createFakeRenderer((root: THREE.Object3D): void => {
      if (root !== scene) return;
      ++draws;
      assert.equal(scene.overrideMaterial, null);
      assert.equal(wall.material, stage.normal);
      assert.equal((sheet.material as THREE.Material).visible, false);
      assert.deepEqual((both.material as THREE.Material[]).map(({ visible }) => visible), [true, false, true]);
    });
    try {
      occludeFilmIndirectStage(stage, renderer, scene, new THREE.PerspectiveCamera(), OCCLUSION,
        { width: 16, height: 16, sample: 0 });
      assert.equal(draws, 1);
      assert.deepEqual([wall, sheet, both].map(({ material }) => material), materials);
      assert.equal(sheet.material, blended);
      assert.equal(blended.visible, true);
    } finally {
      disposeFilmIndirectStage(stage);
      for (const resource of [geometry, solid, blended, pane]) resource.dispose();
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
          i % 8 < 5 ? 0.2 : 0,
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
      rig: {
        rig: {
          type: "rig", id: "rig",
          links: [{ id: "hips", mass: null, solids: [] }],
        },
        root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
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

      // Mixed scene with plain multi-material mesh + sparse-morphed DQ skin of five influences.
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
      assert.ok(readSparseMorphUniforms(variant) !== undefined);
      const patchKeys: string[] = readMaterialShaderPatches(variant).map(
        (patch: IAutoMovieRenderMaterialShaderPatch): string => patch.key,
      );
      assert.ok(patchKeys.includes(SPARSE_MORPH_SHADER_KEY));
      const compiled = compileMaterialShaderSource(variant);
      assert.ok(compiled.vertexShader.includes("automovieMorphPosOffsets"));
      assert.ok(compiled.vertexShader.includes("automovieMorphNormEntries"));
      assert.ok(compiled.vertexShader.includes("#define AUTOMOVIE_SKIN_REST"));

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

  test("applyFilmIndirectPatch leaves a hook that is not its own and names the material", (): void => {
    const stage: IFilmIndirectStage = createFilmIndirectStage();
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const hook = (): void => {};
    material.onBeforeCompile = hook;
    try {
      assert.equal(applyFilmIndirectPatch(material, stage.uniforms), false);
      assert.equal(material.onBeforeCompile, hook);
      assert.deepEqual(readDrawFaults(material).map(({ code }) => code), ["indirect-unpatched"]);
    } finally {
      material.dispose();
      disposeFilmIndirectStage(stage);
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

  test("applyFilmIndirectPatch hoists SH basis outside the 8-corner loop and reuses texel 0", (): void => {
    const stage: IFilmIndirectStage = createFilmIndirectStage();
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    try {
      assert.equal(applyFilmIndirectPatch(material, stage.uniforms), true);
      const { fragmentShader } = compileMaterialShaderSource(material);
      const fnStart: number = fragmentShader.indexOf("vec3 autoMovieProbeIrradiance(");
      const loopStart: number = fragmentShader.indexOf("for ( int c = 0; c < 8; ++ c )", fnStart);
      const basisPos: number = fragmentShader.indexOf("float basis[ 9 ]", fnStart);
      assert.ok(fnStart >= 0 && basisPos > fnStart && basisPos < loopStart);
      assert.equal(fragmentShader.includes("autoMovieProbeAt("), false);
      const texel0Matches = fragmentShader.slice(loopStart, fragmentShader.indexOf("return total > 0.0", loopStart))
        .match(/ivec2\(\s*0\s*,\s*index\s*\)/gu);
      assert.equal(texel0Matches?.length, 1);
    } finally {
      material.dispose();
      disposeFilmIndirectStage(stage);
    }
  });

  test("reuses one omitted material across frames and skips scene.traverse when shown is provided", (): void => {
    const stage: IFilmIndirectStage = createFilmIndirectStage();
    const scene: THREE.Scene = new THREE.Scene();
    const geometry: THREE.BoxGeometry = new THREE.BoxGeometry();
    const blended: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({
      transparent: true,
      depthWrite: false,
    });
    const sheet: THREE.Mesh = new THREE.Mesh(geometry, blended);
    scene.add(sheet);
    const seenOmitted: Set<THREE.Material> = new Set();
    const renderer: IAutoMovieRenderFilmIndirectRenderer = createFakeRenderer(
      (root: THREE.Object3D): void => {
        if (root !== scene) return;
        seenOmitted.add(sheet.material as THREE.Material);
      },
    );
    const shown: readonly THREE.Object3D[] = [scene, sheet];
    const traverseSpy = vi.spyOn(scene, "traverse");
    let disposedOmitted: number = 0;
    try {
      for (let frame: number = 0; frame < 5; ++frame)
        occludeFilmIndirectStage(
          stage,
          renderer,
          scene,
          new THREE.PerspectiveCamera(),
          OCCLUSION,
          { width: 16, height: 16, sample: 0 },
          shown,
        );
      assert.equal(seenOmitted.size, 1);
      assert.equal(traverseSpy.mock.calls.length, 0);
      assert.ok(stage.omitted !== null);
      stage.omitted.addEventListener("dispose", (): void => {
        ++disposedOmitted;
      });
    } finally {
      traverseSpy.mockRestore();
      disposeFilmIndirectStage(stage);
      geometry.dispose();
      blended.dispose();
    }
    assert.equal(disposedOmitted, 1);
    assert.equal(stage.omitted, null);

    // Occlusion shader hoists slice trig and logPixels outside the step loop and guards onScreen before viewAt.
    const shader: string = FILM_OCCLUSION_SHADERS.occlusion;
    const stepLoop: number = shader.indexOf("for ( int step_ = 0; step_ < uSteps; ++ step_ )");
    assert.ok(stepLoop > 0);
    const stepBody: string = shader.slice(stepLoop);
    assert.equal(stepBody.includes("pow("), false);
    assert.ok(stepBody.indexOf("onScreen( uv0 )") < stepBody.indexOf("viewAt( uv0 )"));
    assert.ok(stepBody.indexOf("onScreen( uv1 )") < stepBody.indexOf("viewAt( uv1 )"));
  });
});
