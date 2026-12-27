import * as THREE from "three";

import { LIGHT_PATTERN_SLOTS } from "./LIGHT_PATTERN_SLOTS";

/**
 * Immutable 1x1x1 dummy texture and identity slot matrices used as unbound
 * shader uniform defaults when no scene light-pattern store is active.
 */
export const EMPTY_LIGHT_PATTERN_UNIFORMS: {
  readonly texture: THREE.DataArrayTexture;
  readonly places: readonly THREE.Matrix4[];
} = {
  texture: createFallbackTexture(),
  places: Object.freeze(
    Array.from(
      { length: LIGHT_PATTERN_SLOTS },
      (): THREE.Matrix4 => new THREE.Matrix4(),
    ),
  ),
};

function createFallbackTexture(): THREE.DataArrayTexture {
  const one: number = THREE.DataUtils.toHalfFloat(1);
  const texture: THREE.DataArrayTexture = new THREE.DataArrayTexture(
    new Uint16Array([one, one, one, one]),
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
