import { AutoMovieGeometryMetaball } from "@automovie/geometry";
import type { IAutoMovieMetaball } from "@automovie/interface";

import type { IMetaballCoverage } from "./IMetaballCoverage";
import type { IMetaballProbe } from "./IMetaballProbe";

/**
 * Count the area whose two offsets lie on either side of a field's surface.
 *
 * The change of side proves that the surface passes within the tolerance along
 * the normal, which a first-order distance cannot.
 */
export function measureMetaballCoverage(
  balls: readonly IAutoMovieMetaball.IBall[],
  probes: readonly IMetaballProbe[],
): IMetaballCoverage {
  const field: AutoMovieGeometryMetaball.IPrepared =
    AutoMovieGeometryMetaball.prepare({ version: 1, balls: [...balls] });
  let complete: boolean = true;
  let missing: number = 0;
  let sum: number = 0;
  for (const { centroid, inside, outside, weight } of probes) {
    const residual = field.density(centroid) - 1;
    sum += weight * (residual * residual);
    if (field.density(inside) >= 1 && field.density(outside) <= 1) continue;
    complete = false;
    missing += weight;
  }
  return {
    complete,
    coverage: complete ? 1 : Math.max(0, 1 - missing),
    residual: Math.sqrt(sum),
  };
}
