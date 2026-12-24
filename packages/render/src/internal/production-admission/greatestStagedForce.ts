import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

/**
 * The greatest force of a motion in newtons, read where the pieces of its curves meet, or
 * 0 where no force was computed. It only scales the drawn arrows, so a peak between two
 * of these seconds makes one arrow a little longer than the scale says.
 */
export function greatestStagedForce({
  curves,
  relations,
}: Pick<IAutoMovieStagedMotion, "curves" | "relations">): number {
  const force: Float64Array = new Float64Array(3);
  let greatest: number = 0;
  for (const { force: number } of relations) {
    if (number < 0) continue;
    const curve: IAutoMovieStagedCurve = curves[number]!;
    for (const second of curve.times) {
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(
        curve,
        second,
        "right",
        force,
      );
      greatest = Math.max(
        greatest,
        Math.hypot(force[0]!, force[1]!, force[2]!),
      );
    }
  }
  return greatest;
}
