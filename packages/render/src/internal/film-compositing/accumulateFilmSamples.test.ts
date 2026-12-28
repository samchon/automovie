import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieFilmOptics } from "@automovie/interface";
import { AutoMovieRenderDrawFilm } from "../../index";
import * as THREE from "three";

import { addPanelCaster } from "../environment-lighting/addPanelCaster";
import { FittedSunShadow } from "../environment-lighting/FittedSunShadow";
import { createFilmResponseRendererDouble } from "../test/render/createFilmResponseRendererDouble";
import { drawShadowMaps } from "../test/render/drawShadowMaps";
import { nclose } from "@automovie/config";

/**
 * A frame's shutter samples are placed at the midpoints of equal strata of the
 * trailing shutter interval, in ascending time, and the frame's own second is
 * placed last.
 *
 * Scenarios:
 *
 * 1. With `samples: 4`, `angle: 180` and 24 fps at t = 1, the scene is placed at 1
 *    − (1/48) × (3.5, 2.5, 1.5, 0.5) / 4, ascending, then at 1; the stage
 *    receives indices 0 to 3, each with a count of 4, and the camera resolved
 *    at each sample's second.
 * 2. A lens without a shutter draws every sample at t, where the caller has placed
 *    the scene, so nothing is placed again while all four samples are drawn.
 * 3. A parallel camera has no angle and no aperture: the same shutter gives the
 *    same seconds, through the camera itself.
 *
 */
test("places shutter samples at stratum midpoints of the trailing interval, then the frame second", async (): Promise<void> => {
  const optics: IAutoMovieFilmOptics = {
    ev100: 10,
    toneMapping: "none",
    samples: 4,
    shutter: { angle: 180 },
  };
  const expected: number[] = [3.5, 2.5, 1.5, 0.5].map(
    (stratum: number): number => 1 - ((1 / 48) * stratum) / 4,
  );

  async function record(
    frame: IAutoMovieFilmOptics,
    camera: THREE.Camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100),
    fovY: number | null = 45,
  ): Promise<{
    placed: number[];
    drawn: [number, number, number][];
    seen: THREE.Camera[];
  }> {
    const placed: number[] = [];
    const drawn: [number, number, number][] = [];
    const seen: THREE.Camera[] = [];
    let resolved: number = -1;
    await AutoMovieRenderDrawFilm.accumulateSamples({
      stage: {
        accumulate: (props: {
          index: number;
          count: number;
          camera: THREE.Camera;
        }): void => {
          drawn.push([props.index, props.count, resolved]);
          seen.push(props.camera);
        },
      },
      renderer: createFilmResponseRendererDouble({
        toneMapping: THREE.NoToneMapping,
        exposure: 1,
      }).renderer,
      scene: new THREE.Scene(),
      optics: frame,
      seconds: 1,
      fps: 24,
      fovY,
      width: 64,
      height: 36,
      seek: async (at: number): Promise<void> => {
        placed.push(at);
      },
      camera: (at: number): THREE.Camera => {
        resolved = at;
        return camera;
      },
      scratch: new THREE.PerspectiveCamera(),
    });
    return { placed, drawn, seen };
  }

  const shutter: { placed: number[]; drawn: [number, number, number][] } =
    await record(optics);
  assert.deepEqual([shutter.placed.length, shutter.placed[4]], [5, 1]);
  assert.deepEqual(shutter.drawn.map(([index, count]): number[] => [index, count]), [[0, 4], [1, 4], [2, 4], [3, 4]]);
  for (const [index, second] of expected.entries()) {
    assert.ok(nclose(shutter.placed[index]!, second, 1e-12), `sample ${index} placed at ${shutter.placed[index]}`);
    assert.ok(nclose(shutter.drawn[index]![2], second, 1e-12), `sample ${index} drawn at ${shutter.drawn[index]![2]}`);
  }

  const still: { placed: number[]; drawn: [number, number, number][] } = await record({
    ev100: 10,
    toneMapping: "none",
    samples: 4,
    lens: { fNumber: 2, focusDistance: 3 },
  });
  assert.deepEqual(still.placed, []);
  assert.deepEqual(still.drawn, [[0, 4, 1], [1, 4, 1], [2, 4, 1], [3, 4, 1]]);

  const parallel: THREE.OrthographicCamera = new THREE.OrthographicCamera();
  const flat: { placed: number[]; seen: THREE.Camera[] } = await record(
    { ...optics, lens: { fNumber: 2, focusDistance: 3 } },
    parallel,
    null,
  );
  assert.deepEqual(flat.placed, shutter.placed);
  assert.ok(flat.seen.every((camera: THREE.Camera): boolean => camera === parallel));
});

test("sixteen lens samples read the bounds for an unbounded sun twice, and shutter samples at each", async (): Promise<void> => {
  const sun: THREE.DirectionalLight = new THREE.DirectionalLight();
  sun.shadow = new FittedSunShadow() as unknown as THREE.DirectionalLightShadow;
  const glass: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ transparent: true }));
  glass.castShadow = glass.receiveShadow = sun.castShadow = true;
  let reads: number = 0;
  glass.geometry.computeBoundingSphere();
  const bounds: THREE.Sphere = glass.geometry.boundingSphere!;
  bounds.clone = (): THREE.Sphere => {
    ++reads;
    return new THREE.Sphere().copy(bounds);
  };
  const scene: THREE.Scene = new THREE.Scene().add(sun, glass);
  const { renderer } = createFilmResponseRendererDouble({ toneMapping: THREE.NoToneMapping, exposure: 1 });
  async function frame(shutter: boolean): Promise<number[]> {
    reads = 0;
    const maps: Map<THREE.LightShadow, number> = new Map();
    await AutoMovieRenderDrawFilm.accumulateSamples({
      scene, renderer, camera: () => new THREE.PerspectiveCamera(), scratch: new THREE.PerspectiveCamera(),
      seconds: 1, fps: 24, fovY: 45, width: 32, height: 16,
      seek: async () => {},
      optics: {
        ev100: 10, toneMapping: "none", samples: 16,
        lens: { fNumber: 2, focusDistance: 3 },
        ...(shutter && { shutter: { angle: 180 } }),
      },
      stage: { accumulate: ({ camera }): void => drawShadowMaps(renderer.shadowMap, scene, camera, maps) },
    });
    return [maps.get(sun.shadow)!, reads];
  }
  assert.deepEqual(await frame(false), [16, 2]);
  assert.deepEqual(await frame(true), [16, 16]);
});

test("four lens samples share fixed point and spot shadows only within one frame", async () => {
  const scene = new THREE.Scene();
  const panel = new THREE.RectAreaLight();
  const lights = [new THREE.PointLight(), new THREE.SpotLight(), new THREE.DirectionalLight(), addPanelCaster(panel)];
  scene.add(...lights.slice(0, 3), panel);
  for (const light of lights) light.castShadow = true;
  const camera = new THREE.PerspectiveCamera();
  const counts: number[] = [];
  async function frame(shutter: boolean, change?: (index: number) => void): Promise<number[]> {
    counts.fill(0);
    await AutoMovieRenderDrawFilm.accumulateSamples({
      scene, camera: () => camera, scratch: new THREE.PerspectiveCamera(),
      renderer: createFilmResponseRendererDouble({ toneMapping: THREE.NoToneMapping, exposure: 1 }).renderer,
      seconds: 1, fps: 24, fovY: 45, width: 32, height: 16,
      seek: async () => {},
      optics: {
        ev100: 10, toneMapping: "none", samples: 4,
        lens: { fNumber: 2, focusDistance: 3 },
        ...(shutter && { shutter: { angle: 180 } }),
      },
      stage: {
        accumulate({ index }): void {
          change?.(index);
          for (const [i, { shadow }] of lights.entries()) {
            if (!shadow.autoUpdate && !shadow.needsUpdate) continue;
            shadow.map ??= new THREE.WebGLRenderTarget(1, 1);
            shadow.needsUpdate = false;
            counts[i] = (counts[i] ?? 0) + 1;
          }
        },
      },
    });
    return counts;
  }
  try {
    assert.deepEqual(await frame(false), [1, 1, 4, 4]);
    assert.deepEqual(await frame(false), [1, 1, 4, 4]);
    assert.deepEqual(await frame(true), [4, 4, 4, 4]);
    assert.deepEqual(await frame(false, (index) => {
      if (index === 0) camera.layers.enable(1);
    }), [4, 4, 4, 4]);
    camera.layers.disable(1);
    assert.deepEqual(await frame(false, (index) => {
      if (index === 1) lights[0]!.shadow.needsUpdate = true;
    }), [2, 1, 4, 4]);
    await assert.rejects(frame(false, (index) => {
      if (index === 1) throw new Error("draw failed");
    }), /draw failed/);
    assert.ok(lights.every(({ shadow }) => shadow.autoUpdate));
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ transparent: true }));
    mesh.castShadow = true;
    scene.add(mesh);
    assert.deepEqual(await frame(false), [4, 4, 4, 4]);
  } finally {
    for (const { shadow } of lights) shadow.dispose();
  }
});
