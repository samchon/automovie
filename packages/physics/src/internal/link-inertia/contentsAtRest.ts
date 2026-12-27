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
  const next: number = rows.findIndex((row) => row.share > full);
  if (next <= 0) return [rows[next < 0 ? rows.length - 1 : 0]!.mass];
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
