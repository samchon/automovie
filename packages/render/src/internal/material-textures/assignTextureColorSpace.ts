import * as THREE from "three";

/**
 * Give a texture the colour space of the slot it is read in.
 *
 * The device decodes sRGB for bytes only, so an sRGB slot over a half-float
 * image takes a byte copy of it. The copy belongs to this texture; whoever hands
 * out several textures over one image makes it once and clones the result, as
 * `readByteTexture` does for a texture cache. An image of linear light, as OpenEXR
 * and Radiance hold, is linear in every slot.
 */
export function assignTextureColorSpace(
  texture: THREE.Texture,
  colorSpace: THREE.ColorSpace,
): void {
  if (texture.colorSpace === THREE.LinearSRGBColorSpace) return;
  texture.colorSpace = colorSpace;
  if (
    colorSpace !== THREE.SRGBColorSpace ||
    texture.type !== THREE.HalfFloatType ||
    !(texture instanceof THREE.DataTexture)
  )
    return;
  const { data, width, height } = texture.source.data as {
    data: Uint16Array;
    width: number;
    height: number;
  };
  texture.source = new THREE.TextureSource({
    data: Uint8Array.from(data, (half: number): number =>
      Math.round(255 * THREE.DataUtils.fromHalfFloat(half)),
    ),
    width,
    height,
  });
  texture.source.needsUpdate = true;
  texture.type = THREE.UnsignedByteType;
}
