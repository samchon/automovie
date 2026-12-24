import * as THREE from "three";

/**
 * Give a texture the colour space of the slot it is read in.
 *
 * The device decodes sRGB for bytes only, so an sRGB slot over a half-float
 * image takes a byte copy of it, made once for all textures over that image.
 */
export function assignTextureColorSpace(
  texture: THREE.Texture,
  colorSpace: THREE.ColorSpace,
): void {
  texture.colorSpace = colorSpace;
  if (
    colorSpace !== THREE.SRGBColorSpace ||
    texture.type !== THREE.HalfFloatType ||
    !(texture instanceof THREE.DataTexture)
  )
    return;
  const { source }: THREE.DataTexture = texture;
  let bytes: THREE.DataTexture["source"] | undefined = BYTE_SOURCES.get(source);
  if (bytes === undefined) {
    const { data, width, height } = source.data as {
      data: Uint16Array;
      width: number;
      height: number;
    };
    bytes = new THREE.TextureSource({
      data: Uint8Array.from(data, (half: number): number =>
        Math.round(255 * THREE.DataUtils.fromHalfFloat(half)),
      ),
      width,
      height,
    });
    bytes.needsUpdate = true;
    BYTE_SOURCES.set(source, bytes);
  }
  texture.source = bytes;
  texture.type = THREE.UnsignedByteType;
}

const BYTE_SOURCES: WeakMap<object, THREE.DataTexture["source"]> = new WeakMap();
