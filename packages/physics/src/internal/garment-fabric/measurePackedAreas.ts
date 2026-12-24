import type { IFabricElement } from "./IFabricElement";

/**
 * Take the share of its rest area at which each face is only as high as the cloth is thick.
 *
 * Codim-IPC (Li et al. 2021, doi 10.1145/3450626.3459767) keeps the cloth's thickness
 * between any two of its parts, and gives a face the `ln J` of a neo-Hookean membrane, whose
 * energy has no limit as the area vanishes. That contact leaves out a corner and the edges of
 * its own faces, and the yarn law here lets a sheared face lose all of its area at a finite
 * cost. So the face itself keeps that thickness, by the same barrier.
 */
export function measurePackedAreas(
  thickness: number,
  elements: readonly IFabricElement[],
): Float64Array {
  // The gradient of a corner's share is one over its height above the opposite edge.
  return Float64Array.from(elements, ({ warp: [a, b], weft: [c, d] }) =>
    Math.min(
      1,
      thickness * Math.max(Math.hypot(a, c), Math.hypot(b, d), Math.hypot(a + b, c + d)),
    ),
  );
}
