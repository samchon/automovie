import { AutoMovieGeometryMetaball } from "@automovie/geometry";
import type { IAutoMovieMetaball } from "@automovie/interface";

import type { IMetaballDistance } from "./IMetaballDistance";
import type { IMetaballEvaluation } from "./IMetaballEvaluation";
import type { IMetaballObjective } from "./IMetaballObjective";
import type { IMetaballProbe } from "./IMetaballProbe";
import { METABALL_HARDNESS_PRIOR_WEIGHT } from "./METABALL_HARDNESS_PRIOR_WEIGHT";
import { readMetaballDistance } from "./readMetaballDistance";
import { shiftMetaballHardness } from "./shiftMetaballHardness";

/**
 * Measure a field against the samples of a surface.
 *
 * Every sample counts by its area, and all of them together as often as there
 * are samples. A fitted hardness adds a weak tie-breaking prior weighted by
 * {@link METABALL_HARDNESS_PRIOR_WEIGHT}, half the weighted square of its
 * {@link shiftMetaballHardness}. It decides only where the samples say nothing,
 * as for a lone ball.
 *
 * @returns `null` where the field leaves the range of the numbers.
 */
export function measureMetaballField(
  balls: readonly IAutoMovieMetaball.IBall[],
  objective: IMetaballObjective,
  unchanged?: (at: number) => IMetaballDistance | undefined,
): IMetaballEvaluation | null {
  const { probes, tolerance, bound, hardness }: IMetaballObjective = objective;
  let field: AutoMovieGeometryMetaball.IPrepared;
  try {
    field =
      AutoMovieGeometryMetaball.prepare({ version: 1, balls: [...balls] });
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
  let sum: number = 0;
  const distances: IMetaballDistance[] = probes.map(
    (probe: IMetaballProbe, at: number): IMetaballDistance => {
      const distance: IMetaballDistance = unchanged?.(at) ?? readMetaballDistance(
        balls,
        field,
        probe.centroid,
        bound,
      );
      const residual = distance.value / tolerance;
      sum += probe.weight * (residual * residual);
      return distance;
    },
  );
  let cost: number = (probes.length * sum) / 2;
  if (hardness === null)
    for (const { strength } of balls) {
      const shift = shiftMetaballHardness(strength);
      cost += (METABALL_HARDNESS_PRIOR_WEIGHT * (shift * shift)) / 2;
    }
  return cost < Infinity ? { cost, distances } : null;
}
