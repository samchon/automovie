import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieFilmOptics } from "@automovie/interface";
import { AutoMovieRenderDrawFilm } from "../../index";
import * as THREE from "three";

import { createFilmResponseRendererDouble } from "../test/render/createFilmResponseRendererDouble";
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
  assert.ok(shutter.placed.length === 5 &&
      shutter.placed
        .slice(0, 4)
        .every((value: number, index: number): boolean =>
          nclose(value, expected[index]!, 1e-12),
        ) &&
      shutter.placed[4] === 1,
  );
  assert.ok(shutter.drawn.length === 4 &&
      shutter.drawn.every(
        ([index, count, at]: [number, number, number]): boolean =>
          count === 4 && nclose(at, expected[index]!, 1e-12),
      ) &&
      shutter.drawn
        .map(([index]: [number, number, number]): number => index)
        .join() === "0,1,2,3",
  );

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
