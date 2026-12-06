import type {
  IAutoMovieIrradianceProbe,
  IAutoMovieIrradianceVolume,
} from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createFilmProbeTexture } from "./createFilmProbeTexture";

/** Probe `p`'s coefficient `c` is `100 * p + c`, so every texel names its source. */
function volume(valid: readonly boolean[]): IAutoMovieIrradianceVolume {
  return {
    min: { x: 0, y: 0, z: 0 },
    spacing: 1,
    counts: { x: valid.length, y: 1, z: 1 },
    probes: valid.map((flag: boolean, p: number): IAutoMovieIrradianceProbe => ({
      coefficients: Array.from({ length: 27 }, (_: unknown, c: number): number => 100 * p + c),
      valid: flag,
    })),
  };
}

describe("createFilmProbeTexture", (): void => {
  test("lays nine RGB coefficient texels per probe row, validity in the first texel's alpha only", (): void => {
    const texture: THREE.DataTexture = createFilmProbeTexture(volume([true, false]));
    assert.deepEqual([texture.image.width, texture.image.height], [9, 2]);
    const data: THREE.TypedArray | null = texture.image.data;
    assert.ok(data instanceof Float32Array);
    assert.equal(data.length, 2 * 9 * 4);
    for (let row: number = 0; row < 2; ++row)
      for (let k: number = 0; k < 9; ++k) {
        const at: number = 4 * (9 * row + k);
        assert.deepEqual(
          [...data.subarray(at, at + 4)],
          [100 * row + 3 * k, 100 * row + 3 * k + 1, 100 * row + 3 * k + 2, row === 0 && k === 0 ? 1 : 0],
        );
      }
  });

  test("stores float RGBA sampled nearest without mipmaps, marked for upload", (): void => {
    const texture: THREE.DataTexture = createFilmProbeTexture(volume([true]));
    assert.deepEqual(
      [texture.format, texture.type, texture.minFilter, texture.magFilter, texture.generateMipmaps],
      [THREE.RGBAFormat, THREE.FloatType, THREE.NearestFilter, THREE.NearestFilter, false],
    );
    assert.ok(texture.version > 0);
  });
});
