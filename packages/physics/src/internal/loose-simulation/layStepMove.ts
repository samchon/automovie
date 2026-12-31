import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { layRow } from "./layRow";

/**
 * Lay one cubic through the states of a rigid body at both ends of a step.
 *
 * @param before Its thirteen numbers at the begin.
 * @param after Those at the end.
 * @param start Second of the begin.
 * @param end Second of the end, behind the begin.
 */
export function layStepMove(
  before: Float64Array,
  after: Float64Array,
  start: number,
  end: number,
): AutoMoviePhysicsInfluencePreparing.IMove {
  const isTurned: boolean = before[3]! * after[3]! + before[4]! * after[4]! +
    before[5]! * after[5]! + before[6]! * after[6]! < 0;
  const first: Float64Array = layRow(before, 1);
  const last: Float64Array = layRow(after, isTurned ? -1 : 1);
  const written: Float64Array = new Float64Array(28);
  for (let k: number = 0; k < 7; ++k)
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(written, 4 * k, end - start, first[k]!, first[7 + k]!, last[k]!, last[7 + k]!);
  const times: Float64Array = Float64Array.of(start, end);
  return {
    place: { kind: "place", width: 3, times, coefficients: written.subarray(0, 12) },
    attitude: { kind: "attitude", width: 4, times, coefficients: written.subarray(12) },
  };
}
