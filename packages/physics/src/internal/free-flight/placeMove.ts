import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/** Write place and unit attitude of a stored movement, seven numbers from `at` on. */
export function placeMove(
  { place, attitude }: AutoMoviePhysicsInfluencePreparing.IMove,
  second: number,
  out: Float64Array,
  at: number,
): void {
  Cubic.readStagedCurve(place, second, "right", out, undefined, at);
  Cubic.readStagedCurve(attitude, second, "right", out, undefined, at + 3);
  const qx: number = out[at + 3];
  const qy: number = out[at + 4];
  const qz: number = out[at + 5];
  const qw: number = out[at + 6];
  const size: number = Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw);
  for (let k: number = at + 3; k < at + 7; ++k) out[k] /= size;
}
