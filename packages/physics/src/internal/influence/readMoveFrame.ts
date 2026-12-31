import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { writeMoveFrame } from "./writeMoveFrame";

/**
 * Read a stored movement at a second as a frame in motion.
 *
 * The turning speed is twice the rate of the stored quaternion times its inverse, which
 * holds for a quaternion of any length.
 *
 * @param side Whose rates count at a knot: those before it or those after it.
 */
export function readMoveFrame(
  { place, attitude }: AutoMoviePhysicsInfluencePreparing.IMove,
  second: number,
  out: Float64Array,
  at: number,
  side: "left" | "right" = "right",
  values: Float64Array = new Float64Array(7),
  rates: Float64Array = new Float64Array(7),
): void {
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(place, second, side, values, rates, 0);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(attitude, second, side, values, rates, 3);
  writeMoveFrame(values, rates, out, at);
}
