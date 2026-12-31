import type { ILooseLayer } from "./ILooseLayer";
import { comparePressure } from "./comparePressure";
import { readLayerDepth } from "./readLayerDepth";

/**
 * Read which share of its speed measured matter gives back after a blow, or `null` when none of it states what stays.
 *
 * The force falls evenly to nothing at the depth that stays, so a layer that keeps a share of its depth keeps the same share
 * of the work. Layers over each other carry one pressure, so each counts by its depth under the greatest one that was
 * measured of all of them.
 *
 * @reference Johnson, Contact Mechanics, 1985, section 11.5: the rebound of a blow follows from the work that comes back
 */
export function returnOfLayers(layers: readonly ILooseLayer[]): number | null {
  if (!layers.some(({ pressed: { keeps } }) => (keeps ?? 0) > 0)) return null;
  let force = 0;
  let area = 0;
  for (const { pressed } of layers) {
    const last = pressed.rows[pressed.rows.length - 1]!.force;
    if (area === 0 || comparePressure(last, pressed.area, force, area) < 0) {
      force = last;
      area = pressed.area;
    }
  }
  // Scale both sums by the deepest layer so the total cannot overflow.
  let scale = 0;
  let returned = 0;
  let total = 0;
  for (const { pressed } of layers) {
    const depth = readLayerDepth(pressed, force, area);
    if (depth === 0) continue;
    if (depth > scale) {
      returned *= scale / depth;
      total *= scale / depth;
      scale = depth;
    }
    total += depth / scale;
    returned += (1 - (pressed.keeps ?? 0)) * (depth / scale);
  }
  return total === 0 ? null : Math.sqrt(returned / total);
}
