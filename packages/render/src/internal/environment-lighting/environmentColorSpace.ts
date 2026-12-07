import * as THREE from "three";

import { readEnvironmentColorSpace } from "./readEnvironmentColorSpace";

/**
 * Choose the environment color-space convention from decoded texture storage.
 *
 * Unsigned-byte textures are treated as sRGB; all other component types are
 * treated as linear. The decoder must supply data consistent with that
 * convention. Storage type alone does not establish an image's color profile,
 * transfer function or physical radiance, and this helper inspects none of
 * those properties. Material bindings have their own color-space role.
 */
export function environmentColorSpace(
  texture: THREE.Texture,
): THREE.ColorSpace {
  return readEnvironmentColorSpace(texture) === "srgb"
    ? THREE.SRGBColorSpace
    : THREE.LinearSRGBColorSpace;
}
