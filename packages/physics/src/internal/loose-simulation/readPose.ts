import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ILoosePose } from "./ILoosePose";

/**
 * Read all coordinates of a body at a second in their own units.
 *
 * @param turns Radians and metres of all loose coordinates.
 */
export function readPose(
  { numbers, units, still, led }: ILoosePose,
  turns: Float64Array,
  second: number,
): Float64Array {
  const values: Float64Array = still.slice();
  for (const { coordinate, curve } of led)
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", values, null, coordinate);
  for (const [coordinate, number] of numbers.entries())
    if (number >= 0) values[coordinate] = turns[number] / units[coordinate];
  return values;
}
