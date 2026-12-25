import * as THREE from "three";

import { LIGHT_PATTERN_EDGE } from "./LIGHT_PATTERN_EDGE";

/** Lights with a pattern that can shine at once. */
const SLOTS: number = 8;

/**
 * The patterns of the lights that are drawn, one layer for each, and where those
 * lights stand.
 *
 * three.js copies the uniforms of its programs for each material and keeps what an
 * array holds, so one texture and the same matrices reach every material. The
 * matrix of a slot is the light's own `matrixWorld`, so nothing has to follow a
 * light that moves.
 */
export const LIGHT_PATTERNS: {
  readonly texture: THREE.DataArrayTexture;
  readonly places: readonly THREE.Matrix4[];

  /** The light of each slot, or null for a free one. */
  readonly holders: (WeakRef<THREE.Light> | null)[];

  /** Texels of a slot as half floats; the memory is taken with the first pattern. */
  layer(slot: number): Uint16Array;
} = {
  texture: createTexture(),
  places: Array.from({ length: SLOTS }, (): THREE.Matrix4 => new THREE.Matrix4()),
  holders: new Array<WeakRef<THREE.Light> | null>(SLOTS).fill(null),
  layer: (slot: number): Uint16Array => {
    const { texture }: typeof LIGHT_PATTERNS = LIGHT_PATTERNS;
    const size: number = LIGHT_PATTERN_EDGE ** 2 * 4;
    if (texture.image.width !== LIGHT_PATTERN_EDGE) {
      // The storage of a texture on the GPU cannot change its size.
      texture.dispose();
      texture.image = {
        data: new Uint16Array(size * SLOTS),
        width: LIGHT_PATTERN_EDGE,
        height: LIGHT_PATTERN_EDGE,
        depth: SLOTS,
      };
    }
    texture.needsUpdate = true;
    return (texture.image.data as Uint16Array).subarray(slot * size, (slot + 1) * size);
  },
};

function createTexture(): THREE.DataArrayTexture {
  const texture: THREE.DataArrayTexture = new THREE.DataArrayTexture(
    new Uint16Array(4),
    1,
    1,
    1,
  );
  texture.type = THREE.HalfFloatType;
  texture.format = THREE.RGBAFormat;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
