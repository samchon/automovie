import * as THREE from "three";

import { SHADOW_SOURCES } from "./SHADOW_SOURCES";

/**
 * Give a shadow the size of its light's source.
 *
 * three.js hands one number, `radius`, to every filter, and it means a blur in
 * texels. While the shadow holds a plain depth map, which only the soft filter
 * reads, the number is the size of the source with a minus sign instead.
 *
 * @param size Width in metres, or `2 tan(A / 2)` of the angle `A` of a far
 *   source; 0 for a point.
 */
export function setShadowSource(shadow: THREE.LightShadow, size: number): void {
  const held: ReturnType<typeof SHADOW_SOURCES.get> = SHADOW_SOURCES.get(
    shadow,
  );
  if (held !== undefined) {
    held.size = size;
    return;
  }
  if (size === 0) return;
  const source: { size: number; blur: number } = { size, blur: shadow.radius };
  SHADOW_SOURCES.set(shadow, source);
  Object.defineProperty(shadow, "radius", {
    configurable: true,
    enumerable: true,
    get: (): number => {
      const { map }: THREE.LightShadow = shadow;
      const depth: THREE.DepthTexture | null = map?.depthTexture ?? null;
      const plain: boolean =
        map !== null &&
        map.texture.format !== THREE.RGFormat &&
        depth !== null &&
        depth.compareFunction === null;
      return plain ? -source.size : source.blur;
    },
    set: (value: number): void => {
      source.blur = value;
    },
  });
}
