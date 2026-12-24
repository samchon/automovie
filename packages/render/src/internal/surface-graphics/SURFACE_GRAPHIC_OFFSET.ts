import type * as THREE from "three";

/**
 * How a graphic is drawn before the surface it lies on: nearer by some steps of
 * the depth buffer and by its slope, so no gap opens however near or far it is.
 *
 * @reference three.js 0.187.0 `examples/webgl_decals.html` (MIT), whose decal
 *   material has the factor -4
 */
export const SURFACE_GRAPHIC_OFFSET: Required<
  Pick<THREE.MaterialParameters, "polygonOffset" | "polygonOffsetFactor" | "polygonOffsetUnits">
> = {
  polygonOffset: true,
  polygonOffsetFactor: -4,
  polygonOffsetUnits: -4,
};
