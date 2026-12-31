import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/** Write place and unit attitude of a stored movement, seven numbers from `at` on. */
export function placeMove(
  move: AutoMoviePhysicsInfluencePreparing.IMove | Float64Array,
  second: number,
  out: Float64Array,
  at: number,
  side: "left" | "right" = "right",
): void {
  if (move instanceof Float64Array) {
    for (let axis = 0; axis < 7; ++axis) out[at + axis] = move[axis];
  } else {
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(move.place, second, side, out, undefined, at);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(move.attitude, second, side, out, undefined, at + 3);
  }
  const qx: number = out[at + 3];
  const qy: number = out[at + 4];
  const qz: number = out[at + 5];
  const qw: number = out[at + 6];
  const size: number = Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw);
  for (let k: number = at + 3; k < at + 7; ++k) out[k] /= size;
}
