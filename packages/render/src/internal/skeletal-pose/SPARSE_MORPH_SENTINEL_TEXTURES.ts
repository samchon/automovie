import * as THREE from "three";

/**
 * Immutable 1x1 sentinel textures bound whenever a shared material draws a
 * geometry with no active sparse morph targets, preventing unbound WebGL2
 * sampler bindings and avoiding retention of disposed region textures.
 */
export const SPARSE_MORPH_SENTINEL_TEXTURES: {
  readonly offsets: THREE.DataTexture;
  readonly posEntries: THREE.DataTexture;
  readonly normEntries: THREE.DataTexture;
} = (() => {
  const configure = (texture: THREE.DataTexture): THREE.DataTexture => {
    texture.minFilter = THREE.NearestFilter;
    texture.magFilter = THREE.NearestFilter;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.generateMipmaps = false;
    texture.flipY = false;
    texture.unpackAlignment = 4;
    texture.needsUpdate = true;
    return texture;
  };
  return {
    offsets: configure(
      new THREE.DataTexture(
        new Uint32Array(1),
        1,
        1,
        THREE.RedIntegerFormat,
        THREE.UnsignedIntType,
      ),
    ),
    posEntries: configure(
      new THREE.DataTexture(
        new Float32Array(4),
        1,
        1,
        THREE.RGBAFormat,
        THREE.FloatType,
      ),
    ),
    normEntries: configure(
      new THREE.DataTexture(
        new Uint16Array(4),
        1,
        1,
        THREE.RGBAFormat,
        THREE.HalfFloatType,
      ),
    ),
  };
})();
