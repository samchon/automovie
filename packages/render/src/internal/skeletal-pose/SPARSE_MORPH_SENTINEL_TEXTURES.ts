import * as THREE from "three";

import { createTableTexture } from "../scene-assembly/createTableTexture";

/**
 * Immutable 1x1 sentinel textures bound whenever a shared material draws a
 * geometry with no active sparse morph targets, preventing unbound WebGL2
 * sampler bindings and avoiding retention of disposed region textures.
 *
 * Three process-lifetime 1x1 textures (28 bytes total: `R32UI` 4 B + `RGBA32F`
 * 16 B + `RGBA16F` 8 B) are shared across all sparse-morph uniform sets rather
 * than allocated per material. Individual `WebGLRenderer` instances release
 * their GL handles when `renderer.dispose()` runs; scene-teardown assertions
 * that keep a renderer open after drawing a sparse-morphed mesh observe this
 * constant 3-texture floor.
 */
export const SPARSE_MORPH_SENTINEL_TEXTURES: {
  readonly offsets: THREE.DataArrayTexture;
  readonly posEntries: THREE.DataArrayTexture;
  readonly normEntries: THREE.DataArrayTexture;
} = {
  offsets: createTableTexture(
    new Uint32Array(1),
    [1, 1, 1],
    THREE.RedIntegerFormat,
    THREE.UnsignedIntType,
  ),
  posEntries: createTableTexture(
    new Float32Array(4),
    [1, 1, 1],
    THREE.RGBAFormat,
    THREE.FloatType,
  ),
  normEntries: createTableTexture(
    new Uint16Array(4),
    [1, 1, 1],
    THREE.RGBAFormat,
    THREE.HalfFloatType,
  ),
};
