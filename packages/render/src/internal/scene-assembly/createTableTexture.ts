import * as THREE from "three";

/**
 * Make the texture array that a vertex shader reads as one long table, row by
 * row and layer after layer. Its size comes from
 * `AutoMovieFilmMorphLayoutOperations.size`, and it is always uploaded whole.
 */
export function createTableTexture(
  data: THREE.TypedArray,
  [width, height, layers]: readonly [width: number, height: number, layers: number],
  format: THREE.PixelFormat,
  type: THREE.TextureDataType,
): THREE.DataArrayTexture {
  const texture: THREE.DataArrayTexture = new THREE.DataArrayTexture(
    data,
    width,
    height,
    layers,
  );
  texture.format = format;
  texture.type = type;
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  texture.flipY = false;
  texture.unpackAlignment = 4;
  texture.needsUpdate = true;
  return texture;
}
