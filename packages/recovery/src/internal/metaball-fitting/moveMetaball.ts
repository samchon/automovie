import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  IAutoMovieMetaball,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IMetaballSurface } from "./IMetaballSurface";
import { createMetaball } from "./createMetaball";
import { metaballSizeRatio } from "./metaballSizeRatio";

/**
 * Move the unknowns of one ball by an increment.
 *
 * A ball whose centre left the surface could show where no sample sees it. A
 * centre that moves by less than its distance to the surface cannot cross it,
 * so only a longer move asks for the side.
 *
 * @param step Increments of the centre, of `log d` and, when the hardness is
 *   fitted, of `log(a - 1)`.
 * @returns `null` where the centre leaves the surface or a size the numbers.
 */
export function moveMetaball(
  ball: IAutoMovieMetaball.IBall,
  step: readonly number[],
  surface: Pick<IMetaballSurface, "distance" | "inside">,
): IAutoMovieMetaball.IBall | null {
  const shift: AutoMovieVector3Tuple = [step[0]!, step[1]!, step[2]!];
  const center: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(ball.center, shift);
  const growth: number | undefined = step[4];
  const hardness: number =
    growth === undefined
      ? ball.strength
      : 1 + (ball.strength - 1) * AutoMovieGeometryMath.exp(growth);
  const size: number =
    ball.radius *
    metaballSizeRatio(ball.strength) *
    AutoMovieGeometryMath.exp(step[3]!);
  // An increment whose exponential overflows or vanishes fails the acceptance.
  const representable: boolean =
    hardness > 1 && hardness < Infinity && size > 0 && size < Infinity;
  if (!representable) return null;
  if (
    AutoMovieGeometrySolidVector.norm(shift) > surface.distance(ball.center) &&
    surface.inside(ball.center) &&
    !surface.inside(center)
  )
    return null;
  return createMetaball(ball.id, center, size, hardness);
}
