import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/**
 * Lay the movements of a flight behind each other as one.
 *
 * Each part ends where the next one begins, and what of it lies behind is left out. A
 * cubic counts its seconds from its own begin, so leaving out changes no number.
 *
 * @param parts Movements with the second at which each ends, in order of time.
 */
export function joinFlightPieces(
  parts: readonly { readonly move: AutoMoviePhysicsInfluencePreparing.IMove; readonly end: number }[],
): AutoMoviePhysicsInfluencePreparing.IMove {
  const times: number[] = [parts[0].move.place.times[0]];
  const [place, attitude]: [Float64Array[], Float64Array[]] = [[], []];
  let last: Float64Array | null = null;
  for (const { move, end } of parts) {
    const seconds: Float64Array = move.place.times;
    for (
      let piece: number = 0;
      piece + 1 < seconds.length && seconds[piece] < end;
      ++piece
    ) {
      const to: number = Math.min(seconds[piece + 1], end);
      const own: Float64Array = move.attitude.coefficients.slice(
        16 * piece,
        16 * (piece + 1),
      );
      // Both signs of a quaternion are one attitude. The whole stays on one side.
      const before: Float64Array | null = last;
      if (
        before &&
        [0, 1, 2, 3].reduce((sum, k) => sum + before[k] * own[4 * k], 0) < 0
      )
        for (let at: number = 0; at < 16; ++at) own[at] = -own[at];
      last =
        Float64Array.from({ length: 4 }, (_, k) => Cubic.cubicValue(own, 4 * k, to - seconds[piece]));
      times.push(to);
      place.push(move.place.coefficients.slice(12 * piece, 12 * (piece + 1)));
      attitude.push(own);
    }
  }
  const gather = (
    kind: "place" | "attitude",
    width: 3 | 4,
    pieces: readonly Float64Array[],
  ): IAutoMovieStagedCurve => {
    const coefficients: Float64Array = new Float64Array(
      4 * width * pieces.length,
    );
    for (const [index, piece] of pieces.entries())
      coefficients.set(piece, 4 * width * index);
    return { kind, width, times: Float64Array.from(times), coefficients };
  };
  return {
    place: gather("place", 3, place),
    attitude: gather("attitude", 4, attitude),
  };
}
