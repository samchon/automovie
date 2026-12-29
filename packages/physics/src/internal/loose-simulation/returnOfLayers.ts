import type { ILooseLayer } from "./ILooseLayer";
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
  let pressure = Infinity;
  for (const { pressed: { rows, area } } of layers)
    pressure = Math.min(pressure, rows[rows.length - 1]!.force / area);
  let lost = 0;
  let total = 0;
  for (const { pressed } of layers) {
    const depth = readLayerDepth(pressed, pressure);
    total += depth;
    lost += (pressed.keeps ?? 0) * depth;
  }
  return Math.sqrt(1 - lost / total);
}
