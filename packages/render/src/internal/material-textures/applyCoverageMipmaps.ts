import * as THREE from "three";

import type { ICoverageMipmap } from "./ICoverageMipmap";
import { createCoverageMipmaps } from "./createCoverageMipmaps";

/**
 * Replace the mipmaps the renderer would generate for a decoded cutout image
 * with ones that keep its coverage.
 *
 * Only a texture that asks for generated mipmaps, samples them and holds RGBA
 * bytes changes. A browser image has no readable bytes here and keeps the
 * generated ones. The second material over a shared texture finds it done.
 */
export function applyCoverageMipmaps(
  texture: THREE.Texture,
  cutoff: number,
): void {
  if (
    !(texture instanceof THREE.DataTexture) ||
    !texture.generateMipmaps ||
    texture.mipmaps.length !== 0 ||
    texture.minFilter === THREE.NearestFilter ||
    texture.minFilter === THREE.LinearFilter ||
    texture.format !== THREE.RGBAFormat ||
    texture.type !== THREE.UnsignedByteType
  )
    return;
  const { data, width, height }: THREE.DataTexture["image"] = texture.image;
  if (!(data instanceof Uint8Array)) return;
  const levels: ICoverageMipmap[] = createCoverageMipmaps(
    { data, width, height },
    cutoff,
    texture.colorSpace === THREE.SRGBColorSpace,
  );
  texture.mipmaps = levels;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
}
