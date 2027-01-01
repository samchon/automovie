import type {
  IAutoMovieFilmShading,
  IAutoMovieIrradianceVolume,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { FittedSunShadow } from "../environment-lighting/FittedSunShadow";
import { drawShadowMaps } from "../test/render/drawShadowMaps";
import type { IBakeFilmProbesImplementationProps } from "./IBakeFilmProbesImplementationProps";
import { bakeFilmLightProbes } from "./bakeFilmLightProbes";
import { collectProbeSurfaces } from "./collectProbeSurfaces";

/**
 * Fake renderer that writes deterministic per-(position, face, texel) radiance
 * and back-face values into the currently bound target's viewport rectangle.
 */
function createMockProbeRenderer(maxTextureSize: number): {
  readonly renderer: IBakeFilmProbesImplementationProps["renderer"];
  readonly readbacks: () => number;
} {
  let activeTarget: THREE.WebGLRenderTarget | null = null;
  let storage: Float32Array = new Float32Array(0);
  let targetWidth: number = 0;
  let targetHeight: number = 0;
  const clearColor: THREE.Color = new THREE.Color(0x000000);
  let clearAlpha: number = 0;
  let readbackCount: number = 0;

  const renderer: IBakeFilmProbesImplementationProps["renderer"] = {
    capabilities: { maxTextureSize },
    shadowMap: { enabled: false, autoUpdate: false },
    autoClear: true,
    toneMapping: THREE.ACESFilmicToneMapping,
    toneMappingExposure: 1.5,
    getRenderTarget: (): THREE.WebGLRenderTarget | null => activeTarget,
    setRenderTarget: (next: THREE.WebGLRenderTarget | null): void => {
      activeTarget = next;
      if (next !== null && (next.width !== targetWidth || next.height !== targetHeight)) {
        targetWidth = next.width;
        targetHeight = next.height;
        storage = new Float32Array(targetWidth * targetHeight * 4);
      }
    },
    getClearColor: (target: THREE.Color): THREE.Color => target.copy(clearColor),
    getClearAlpha: (): number => clearAlpha,
    setClearColor: (color: THREE.ColorRepresentation, alpha?: number): void => {
      clearColor.set(color);
      if (alpha !== undefined) clearAlpha = alpha;
    },
    clear: (): void => {
      storage.fill(0);
    },
    render: (scene: THREE.Scene, camera: THREE.Camera): void => {
      assert.ok(activeTarget !== null);
      const vp: THREE.Vector4 = activeTarget.viewport;
      const vx: number = Math.round(vp.x);
      const vy: number = Math.round(vp.y);
      const vw: number = Math.round(vp.z);
      const vh: number = Math.round(vp.w);
      const isBackPass: boolean = scene.overrideMaterial !== null;
      const px: number = camera.position.x;
      const py: number = camera.position.y;
      const pz: number = camera.position.z;
      const face: number = Math.floor(vx / vw);
      // Mark one specific probe mostly back-facing to exercise validity flagging.
      const mostlyBack: boolean = px > 0.5 && py > 0.5 && pz > 0.5;
      for (let j: number = 0; j < vh; ++j) {
        for (let i: number = 0; i < vw; ++i) {
          const offset: number = ((vy + j) * targetWidth + (vx + i)) * 4;
          if (isBackPass) {
            const flag: number = mostlyBack ? 1 : (i + j + face) % 7 === 0 ? 1 : 0;
            storage[offset] = flag;
            storage[offset + 1] = flag;
            storage[offset + 2] = flag;
            storage[offset + 3] = 1;
          } else {
            storage[offset] = 0.25 + 0.1 * px + 0.03 * face + 0.001 * i;
            storage[offset + 1] = 0.5 + 0.1 * py + 0.02 * face + 0.001 * j;
            storage[offset + 2] = 0.75 + 0.1 * pz + 0.01 * face;
            storage[offset + 3] = 1;
          }
        }
      }
    },
    readRenderTargetPixels: (
      target: THREE.WebGLRenderTarget,
      x: number,
      y: number,
      width: number,
      height: number,
      buffer: Float32Array,
    ): void => {
      assert.equal(target, activeTarget);
      ++readbackCount;
      for (let row: number = 0; row < height; ++row) {
        const src: number = ((y + row) * targetWidth + x) * 4;
        const dst: number = row * width * 4;
        buffer.set(storage.subarray(src, src + width * 4), dst);
      }
    },
  };
  return { renderer, readbacks: (): number => readbackCount };
}

describe("bakeFilmLightProbes", (): void => {
  test("draws a lamp's shadow map once for all probes and an unbounded sun's at each lit face", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const box: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), new THREE.MeshStandardMaterial());
    box.castShadow = box.receiveShadow = true;
    // The bounds of the box are copied whenever the scene is read for the sun.
    let reads: number = 0;
    box.geometry.computeBoundingSphere();
    const bounds: THREE.Sphere = box.geometry.boundingSphere!;
    bounds.clone = (): THREE.Sphere => {
      ++reads;
      return new THREE.Sphere().copy(bounds);
    };
    const lamp: THREE.SpotLight = new THREE.SpotLight();
    const sun: THREE.DirectionalLight = new THREE.DirectionalLight();
    const elsewhere: THREE.SpotLight = new THREE.SpotLight();
    sun.shadow = new FittedSunShadow() as unknown as THREE.DirectionalLightShadow;
    sun.position.set(1, 2, 3);
    elsewhere.layers.set(3);
    lamp.castShadow = sun.castShadow = elsewhere.castShadow = true;
    scene.add(box, lamp, sun, elsewhere);

    const { renderer } = createMockProbeRenderer(64);
    renderer.shadowMap.autoUpdate = true;
    const paint: typeof renderer.render = renderer.render;
    const maps: Map<THREE.LightShadow, number> = new Map();
    const lit: Map<THREE.LightShadow, number> = new Map();
    renderer.render = (root: THREE.Object3D, camera: THREE.Camera): void => {
      drawShadowMaps(renderer.shadowMap, root, camera, scene.overrideMaterial === null ? lit : maps);
      paint(root, camera);
    };
    const volume: IAutoMovieIrradianceVolume = bakeFilmLightProbes({
      renderer,
      scene,
      probes: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 0, z: 0 }, spacing: 1, layer: 0, revision: "0" },
    });
    assert.equal(volume.probes.length, 2);
    assert.equal(maps.size, 0);
    assert.deepEqual([lit.get(lamp.shadow), lit.get(sun.shadow), lit.get(elsewhere.shadow)], [1, 12, undefined]);
    // Once in the first drawing and once for all others.
    assert.equal(reads, 2);

    // The next picture draws every map as before.
    assert.deepEqual([lamp.shadow.autoUpdate, sun.shadow.autoUpdate, renderer.shadowMap.autoUpdate], [true, true, true]);
    drawShadowMaps(renderer.shadowMap, scene, new THREE.PerspectiveCamera(), lit);
    assert.deepEqual([lit.get(lamp.shadow), lit.get(sun.shadow), reads], [2, 13, 3]);
  });

  test("batches multiple probes per strip readback with bit-identical SH output", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const box: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(4, 4, 4),
      new THREE.MeshBasicMaterial(),
    );
    box.layers.set(0);
    scene.add(box);
    const probes: IAutoMovieFilmShading.IProbes = {
      min: { x: 0, y: 0, z: 0 },
      max: { x: 1, y: 1, z: 1 },
      spacing: 1,
      layer: 0,
      revision: "0",
    };

    const single = createMockProbeRenderer(32);
    const half = createMockProbeRenderer(128);
    const full = createMockProbeRenderer(256);

    const ref: IAutoMovieIrradianceVolume = bakeFilmLightProbes({
      renderer: single.renderer,
      scene,
      probes,
    });
    const batched4: IAutoMovieIrradianceVolume = bakeFilmLightProbes({
      renderer: half.renderer,
      scene,
      probes,
    });
    const batched8: IAutoMovieIrradianceVolume = bakeFilmLightProbes({
      renderer: full.renderer,
      scene,
      probes,
    });

    assert.equal(ref.probes.length, 8);
    // 8 probes: 16 readbacks at B=1, 4 readbacks at B=4, 2 readbacks at B=8.
    assert.equal(single.readbacks(), 16);
    assert.equal(half.readbacks(), 4);
    assert.equal(full.readbacks(), 2);
    assert.deepEqual(batched4, ref);
    assert.deepEqual(batched8, ref);

    // Partial last batch: 12 probes (3x2x2) with maxTextureSize=160 -> B=5 (batches 5+5+2).
    const unevenProbes: IAutoMovieFilmShading.IProbes = {
      min: { x: 0, y: 0, z: 0 },
      max: { x: 2, y: 1, z: 1 },
      spacing: 1,
      layer: 0,
      revision: "0",
    };
    const unevenRef = createMockProbeRenderer(32);
    const unevenPartial = createMockProbeRenderer(160);
    const ref12: IAutoMovieIrradianceVolume = bakeFilmLightProbes({
      renderer: unevenRef.renderer,
      scene,
      probes: unevenProbes,
    });
    const partial12: IAutoMovieIrradianceVolume = bakeFilmLightProbes({
      renderer: unevenPartial.renderer,
      scene,
      probes: unevenProbes,
    });
    assert.equal(ref12.probes.length, 12);
    assert.equal(unevenRef.readbacks(), 24);
    assert.equal(unevenPartial.readbacks(), 6);
    assert.deepEqual(partial12, ref12);

    box.geometry.dispose();
    (box.material as THREE.Material).dispose();
  });

  test("draws twelve faces per probe and reads each probe surface vertex once without normals", (): void => {
    const scene = new THREE.Scene();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(4, 4, 4),
      new THREE.MeshBasicMaterial(),
    );
    box.layers.set(1);
    scene.add(box);
    const mock = createMockProbeRenderer(64);
    let renders: number = 0;
    const paint = mock.renderer.render;
    mock.renderer.render = (root: THREE.Object3D, camera: THREE.Camera): void => {
      ++renders;
      paint(root, camera);
    };
    const volume: IAutoMovieIrradianceVolume = bakeFilmLightProbes({
      renderer: mock.renderer,
      scene,
      probes: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 0, z: 0 }, spacing: 1, layer: 1, revision: "0" },
    });
    assert.equal(volume.probes.length, 2);
    assert.equal(renders, 12 * volume.probes.length);
    assert.equal(mock.readbacks(), 2);

    let vertexReads: number = 0;
    const originalVertex = box.getVertexPosition.bind(box);
    box.getVertexPosition = (vertex: number, target: THREE.Vector3): THREE.Vector3 => {
      ++vertexReads;
      return originalVertex(vertex, target);
    };
    let normalReads: number = 0;
    const originalAttribute = box.geometry.getAttribute.bind(box.geometry);
    box.geometry.getAttribute = ((name: string): THREE.BufferAttribute | THREE.InterleavedBufferAttribute => {
      if (name === "normal") ++normalReads;
      return originalAttribute(name);
    }) as typeof box.geometry.getAttribute;
    const layers = new THREE.Layers();
    layers.set(1);
    const surfaces = collectProbeSurfaces(scene, layers);
    assert.equal(surfaces.length, 1);
    assert.equal(vertexReads, box.geometry.getAttribute("position").count);
    const first = surfaces[0]!.triangles();
    const second = surfaces[0]!.triangles();
    assert.equal(first, second);
    assert.equal(vertexReads, box.geometry.getAttribute("position").count);
    assert.equal(normalReads, 0);
    box.geometry.dispose();
    (box.material as THREE.Material).dispose();
  });
});
