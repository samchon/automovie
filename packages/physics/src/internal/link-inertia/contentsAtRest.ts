import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieCombinePhysicalMassProperties } from "@automovie/interface";

import type { AutoMoviePhysicsLinkInertia } from "../../services/AutoMoviePhysicsLinkInertia";
import { readFill } from "../contents-weighing/readFill";
import { spanFill } from "../contents-weighing/spanFill";

/**
 * Interpolate the extensive quantities before combining about a common centre.
 * Each fraction keeps its own centre and principal axes for the parallel-axis shift.
 */
export function contentsAtRest({
  fill,
  rests,
}: AutoMoviePhysicsLinkInertia.IAtRestProps): readonly IAutoMovieCombinePhysicalMassProperties.IPart[] {
  const { rows } = fill;
  const span = spanFill(rows, readFill(fill, (id) => rests.get(id) ?? 0));
  if (span === null) return [];
  const [below, above, way] = span;
  if (below === above) return [rows[below]!.mass];
  return [fraction(rows[below]!.mass, 1 - way), fraction(rows[above]!.mass, way)];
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
