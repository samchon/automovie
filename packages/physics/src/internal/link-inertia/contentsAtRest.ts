import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieCombinePhysicalMassProperties } from "@automovie/interface";

import type { AutoMoviePhysicsLinkInertia } from "../../services/AutoMoviePhysicsLinkInertia";

/**
 * Interpolate the extensive quantities before combining about a common centre.
 * Each fraction keeps its own centre and principal axes for the parallel-axis shift.
 */
export function contentsAtRest({
  fill: { share, channels, rows },
  rests,
}: AutoMoviePhysicsLinkInertia.IAtRestProps): readonly IAutoMovieCombinePhysicalMassProperties.IPart[] {
  const full: number = channels.reduce(
    (sum, { id, factor }) => sum + factor * (rests.get(id) ?? 0),
    share,
  );
  if (rows.length === 0) return [];
  // The upper bound chooses the last matching knot even for coincident shares.
  let next: number = 0;
  let end: number = rows.length;
  while (next < end) {
    const middle: number = Math.floor((next + end) / 2);
    if (rows[middle]!.share > full) end = middle;
    else next = middle + 1;
  }
  if (next === 0 || next === rows.length)
    return [rows[next === 0 ? 0 : next - 1]!.mass];
  const below = rows[next - 1]!;
  const above = rows[next]!;
  const way: number = (full - below.share) / (above.share - below.share);
  if (way === 0) return [below.mass];
  if (way === 1) return [above.mass];
  return [fraction(below.mass, 1 - way), fraction(above.mass, way)];
}

/** Scale the mass and its principal moments by the same fraction. */
function fraction(
  part: IAutoMovieCombinePhysicalMassProperties.IPart,
  amount: number,
): IAutoMovieCombinePhysicalMassProperties.IPart {
  return {
    ...part,
    mass: amount * part.mass,
    inertia: AutoMovieGeometryVector3.scale(part.inertia, amount),
  };
}
