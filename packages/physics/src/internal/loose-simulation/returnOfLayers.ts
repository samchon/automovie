import type { ILooseLayer } from "./ILooseLayer";
import { prepareLayers } from "./prepareLayers";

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
  const pressure: number = Math.min(
    ...layers.map(({ pressed: { rows, area } }) => rows[rows.length - 1].force / area),
  );
  const depths: readonly number[] = layers.map((layer) => {
    const { pressures, leastSum, mostSum } = prepareLayers([layer]);
    return readTableDepth(pressures, leastSum, mostSum, pressure);
  });
  const lost: number = layers.reduce(
    (sum, { pressed: { keeps } }, k) => sum + (keeps ?? 0) * depths[k],
    0,
  );
  return Math.sqrt(1 - lost / depths.reduce((sum, depth) => sum + depth, 0));
}

/** Greatest combined depth of a prepared layer table at a pressure, metres. */
function readTableDepth(
  pressures: Float64Array,
  leastSum: Float64Array,
  mostSum: Float64Array,
  pressure: number,
): number {
  const count: number = pressures.length;
  if (count === 0) return 0;
  if (pressure <= pressures[0]!) return pressure === pressures[0]! ? mostSum[0]! : 0;
  for (let i: number = 1; i < count; ++i) {
    const to: number = pressures[i]!;
    if (pressure > to) continue;
    if (pressure === to) return mostSum[i]!;
    const from: number = pressures[i - 1]!;
    const near: number = mostSum[i - 1]!;
    const far: number = leastSum[i]!;
    return near + ((far - near) * (pressure - from)) / (to - from);
  }
  return mostSum[count - 1]!;
}
