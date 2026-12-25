import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { measureRecoveryTurnDegrees } from "../mesh-measurement/measureRecoveryTurnDegrees";
import type { IRecoveryPathCorners } from "./IRecoveryPathCorners";

/**
 * Find where a path turns by at least a given angle.
 *
 * The two ends of an open path have no turn. A point that repeats its
 * neighbour has none either and is listed apart, so the caller decides whether
 * a repeated point is allowed.
 *
 * @param points The points in path order.
 * @param closed Whether the last point joins the first.
 * @param degrees The least turn of a corner.
 */
export function findRecoveryPathCorners(
  points: readonly Readonly<AutoMovieVector3Tuple>[],
  closed: boolean,
  degrees: number,
): IRecoveryPathCorners {
  const found: IRecoveryPathCorners = { corners: [], unresolved: [] };
  const count: number = points.length;
  const inset: number = closed ? 0 : 1;
  for (let i: number = inset; i < count - inset; i++) {
    const before: Readonly<AutoMovieVector3Tuple> = points[(i + count -
      1) %
      count]!,
      at: Readonly<AutoMovieVector3Tuple> = points[i]!,
      after: Readonly<AutoMovieVector3Tuple> = points[(i + 1) % count]!;
    const turn: number | null = measureRecoveryTurnDegrees(
      [at[0] - before[0], at[1] - before[1], at[2] - before[2]],
      [after[0] - at[0], after[1] - at[1], after[2] - at[2]],
    );
    if (turn === null) found.unresolved.push(i);
    else if (turn >= degrees) found.corners.push(i);
  }
  return found;
}
