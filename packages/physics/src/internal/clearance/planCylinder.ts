import { CYLINDER_SIDES } from "./CYLINDER_SIDES";
import { cylinderSides } from "./cylinderSides";
import { cylinderSpread } from "./cylinderSpread";

/**
 * Reserve at most 8192 vertices and 12288 edges for a proof prism.
 * Count before allocating. When the request exceeds either limit,
 * reuse the prepared enclosure with its full outward excess. A proof
 * spanning that uncertainty must stay undecided.
 */
export function planCylinder(
  radius: number,
  spread?: number,
): { readonly sides: number; readonly excess: number } {
  if (spread !== undefined) {
    const requested = cylinderSides(radius, spread);
    if (requested.sides <= 4096) return requested;
  }
  return { sides: CYLINDER_SIDES, excess: cylinderSpread(radius, CYLINDER_SIDES) };
}
