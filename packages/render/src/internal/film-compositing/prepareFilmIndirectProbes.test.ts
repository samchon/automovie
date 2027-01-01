import type {
  IAutoMovieFilmShading,
  IAutoMovieIrradianceVolume,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderFilmIndirectRenderer } from "../../scene/lighting/IAutoMovieRenderFilmIndirectRenderer";
import { bakeFilmLightProbes } from "./bakeFilmLightProbes";
import { createFilmIndirectStage } from "./createFilmIndirectStage";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";
import { prepareFilmIndirectProbes } from "./prepareFilmIndirectProbes";

function createMockRenderer(maxTextureSize: number): {
  readonly renderer: IAutoMovieRenderFilmIndirectRenderer;
  readonly renders: () => number;
  readonly readbacks: () => number;
} {
  let activeTarget: THREE.WebGLRenderTarget | null = null;
  let storage: Float32Array = new Float32Array(0);
  let targetWidth: number = 0;
  let targetHeight: number = 0;
  const clearColor: THREE.Color = new THREE.Color(0x000000);
  let clearAlpha: number = 0;
  let renders: number = 0;
  let readbacks: number = 0;
  const renderer: IAutoMovieRenderFilmIndirectRenderer = {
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
      ++renders;
      assert.ok(activeTarget !== null);
      const vp: THREE.Vector4 = activeTarget.viewport;
      const vx: number = Math.round(vp.x);
      const vy: number = Math.round(vp.y);
      const vw: number = Math.round(vp.z);
      const vh: number = Math.round(vp.w);
      const back: boolean = scene.overrideMaterial !== null;
      const face: number = Math.floor(vx / vw);
      let energy: number = 0;
      scene.traverse((object: THREE.Object3D): void => {
        if (object instanceof THREE.Light && camera.layers.test(object.layers))
          energy += object.intensity;
      });
      const gain: number = 1 + energy;
      for (let j: number = 0; j < vh; ++j)
        for (let i: number = 0; i < vw; ++i) {
          const offset: number = ((vy + j) * targetWidth + (vx + i)) * 4;
          storage[offset] = back ? 0 : (0.25 + 0.1 * camera.position.x + 0.03 * face + 0.001 * i) * gain;
          storage[offset + 1] = back ? 0 : (0.5 + 0.1 * camera.position.y + 0.02 * face + 0.001 * j) * gain;
          storage[offset + 2] = back ? 0 : (0.75 + 0.1 * camera.position.z + 0.01 * face) * gain;
          storage[offset + 3] = 1;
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
      ++readbacks;
      for (let row: number = 0; row < height; ++row) {
        const src: number = ((y + row) * targetWidth + x) * 4;
        buffer.set(storage.subarray(src, src + width * 4), row * width * 4);
      }
    },
  } as unknown as IAutoMovieRenderFilmIndirectRenderer;
  return {
    renderer,
    renders: (): number => renders,
    readbacks: (): number => readbacks,
  };
}

function probes(maxX: number, revision: string = "0"): IAutoMovieFilmShading.IProbes {
  return {
    min: { x: 0, y: 0, z: 0 },
    max: { x: maxX, y: 0, z: 0 },
    spacing: 1,
    layer: 1,
    revision,
  };
}

describe("prepareFilmIndirectProbes", (): void => {
  test("reuses an identical request and re-bakes changed request fields, disposing each old texture once", (): void => {
    const scene = new THREE.Scene();
    const box = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), new THREE.MeshBasicMaterial());
    box.layers.set(1);
    const light = new THREE.PointLight(0xffffff, 1);
    light.layers.set(1);
    const offLayer = new THREE.PointLight(0xffffff, 1);
    offLayer.layers.set(2);
    scene.add(box, light, offLayer);
    const stage: IFilmIndirectStage = createFilmIndirectStage();
    const mock = createMockRenderer(64);
    const request = probes(1);
    prepareFilmIndirectProbes(stage, mock.renderer, scene, request);
    assert.ok(stage.probes !== null);
    const first = stage.probes;
    const firstRenders: number = mock.renders();
    const firstReadbacks: number = mock.readbacks();
    assert.ok(firstRenders > 0 && firstReadbacks > 0);
    assert.equal(firstRenders, 12 * first.volume.probes.length);
    assert.equal(first.volume.probes.length, 2);
    assert.equal(stage.uniforms.uFilmProbes!.value, first.texture);
    assert.deepEqual(
      [stage.probeMin.x, stage.probeMin.y, stage.probeMin.z],
      [first.volume.min.x, first.volume.min.y, first.volume.min.z],
    );
    assert.deepEqual(
      [stage.probeCounts.x, stage.probeCounts.y, stage.probeCounts.z],
      [first.volume.counts.x, first.volume.counts.y, first.volume.counts.z],
    );

    // Identical request reuses the bake, texture and uniforms with no extra work or disposal.
    let disposed: number = 0;
    const originalDispose = first.texture.dispose.bind(first.texture);
    first.texture.dispose = (): void => {
      ++disposed;
      originalDispose();
    };
    prepareFilmIndirectProbes(stage, mock.renderer, scene, { ...request });
    assert.equal(mock.renders(), firstRenders);
    assert.equal(mock.readbacks(), firstReadbacks);
    assert.equal(stage.probes!.texture, first.texture);
    assert.equal(stage.uniforms.uFilmProbes!.value, first.texture);
    assert.equal(disposed, 0);
    // An off-layer light change with the same revision reuses the bake.
    offLayer.intensity = 10;
    prepareFilmIndirectProbes(stage, mock.renderer, scene, { ...request });
    assert.equal(mock.renders(), firstRenders);
    assert.equal(mock.readbacks(), firstReadbacks);
    assert.equal(stage.probes!.texture, first.texture);
    assert.equal(disposed, 0);

    const changes: ((p: IAutoMovieFilmShading.IProbes) => IAutoMovieFilmShading.IProbes)[] = [
      (p) => ({ ...p, revision: "1" }),
      (p) => ({ ...p, min: { ...p.min, x: 0.5 } }),
      (p) => ({ ...p, max: { ...p.max, y: 0.5 } }),
      (p) => ({ ...p, spacing: 2 }),
      (p) => ({ ...p, layer: 2 }),
    ];
    let previous: { readonly texture: THREE.DataTexture; readonly volume: IAutoMovieIrradianceVolume } = first;
    let currentRequest = request;
    let sawLitChange: boolean = false;
    for (const change of changes) {
      currentRequest = change(currentRequest);
      if (currentRequest.revision === "1") {
        light.intensity = 2;
        sawLitChange = true;
      }
      let oldDisposed: number = 0;
      const oldDispose = previous.texture.dispose.bind(previous.texture);
      previous.texture.dispose = (): void => {
        ++oldDisposed;
        oldDispose();
      };
      const beforeRenders: number = mock.renders();
      prepareFilmIndirectProbes(stage, mock.renderer, scene, currentRequest);
      assert.ok(stage.probes !== null);
      assert.equal(
        mock.renders() - beforeRenders,
        12 * stage.probes!.volume.probes.length,
      );
      assert.equal(oldDisposed, 1);
      assert.ok(stage.probes !== null);
      assert.notEqual(stage.probes!.texture, previous.texture);
      assert.equal(stage.uniforms.uFilmProbes!.value, stage.probes!.texture);
      assert.equal(stage.probes!.volume.spacing, currentRequest.spacing);
      const fresh = createMockRenderer(64);
      const freshVolume = bakeFilmLightProbes({
        renderer: fresh.renderer,
        scene,
        probes: currentRequest,
      });
      assert.deepEqual(stage.probes!.volume, freshVolume);
      if (currentRequest.revision === "1")
        assert.notDeepEqual(stage.probes!.volume, first.volume);
      assert.ok(fresh.renders() > 0);
      assert.deepEqual(
        [stage.probeMin.x, stage.probeMin.y, stage.probeMin.z],
        [stage.probes!.volume.min.x, stage.probes!.volume.min.y, stage.probes!.volume.min.z],
      );
      assert.deepEqual(
        [stage.probeCounts.x, stage.probeCounts.y, stage.probeCounts.z],
        [stage.probes!.volume.counts.x, stage.probes!.volume.counts.y, stage.probes!.volume.counts.z],
      );
      previous = stage.probes!;
    }
    assert.equal(sawLitChange, true);

    // N and 2N probe counts scale face renders and probe counts.
    const stageTwo: IFilmIndirectStage = createFilmIndirectStage();
    const mockTwo = createMockRenderer(64);
    prepareFilmIndirectProbes(stageTwo, mockTwo.renderer, scene, probes(3));
    assert.ok(stageTwo.probes !== null);
    assert.equal(stageTwo.probes.volume.probes.length, 4);
    assert.equal(mockTwo.renders(), 12 * 4);
    assert.equal(mockTwo.renders(), 2 * firstRenders);
    box.geometry.dispose();
    (box.material as THREE.Material).dispose();
  });
});
