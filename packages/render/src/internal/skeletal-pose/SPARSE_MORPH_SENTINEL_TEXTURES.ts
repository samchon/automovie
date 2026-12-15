import * as THREE from "three";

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
