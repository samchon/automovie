import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { FRAME } from "../influence/FRAME";
import { writeMoveFrame } from "../influence/writeMoveFrame";
import type { ILooseMover } from "./ILooseMover";

/**
 * Keep the current position and attitude pieces across the readings of held points,
 * lag links and stored samples. A retry can go backwards. Repeated curves and holds
 * use the ordinary reader for the pass offset, terminal value and zero rate.
 *
 * @param scratch One frame followed by seven values and their rates.
 */
export function prepareLagMover(mover: ILooseMover, scratch: Float64Array): ILooseMover {
  const frame = scratch.subarray(0, FRAME);
  const values = scratch.subarray(FRAME, FRAME + 7);
  const rates = scratch.subarray(FRAME + 7);
  const place = prepare(mover.move.place, 0);
  const attitude = prepare(mover.move.attitude, 3);
  let previous: number | undefined;
  let both: boolean = false;
  let seen: "left" | "right" = "right";
  return {
    ...mover,
    readFrame(second, side, out) {
      if (second !== previous || (!both && side !== seen)) {
        const inside = place(second, side);
        both = attitude(second, side) && inside;
        writeMoveFrame(values, rates, frame, 0);
        previous = second;
        seen = side;
      }
      out.set(frame);
    },
  };

  /** Read the polynomial directly while it applies. True only away from both knots. */
  function prepare(curve: IAutoMovieStagedCurve, offset: number) {
    const { times, width } = curve;
    let first: number = Infinity;
    let last: number = -Infinity;
    let piece: Float64Array | undefined;
    return (second: number, side: "left" | "right"): boolean => {
      if (!piece || !(side === "left" ? first < second && second <= last : first <= second && second < last)) {
        const spot = curve.repeats ? null : AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, second, side);
        if (!spot || spot.outside) {
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, values, rates, offset);
          return false;
        }
        const index: number = spot.piece;
        first = times[index]!;
        last = times[index + 1]!;
        piece = curve.coefficients.subarray(4 * width * index, 4 * width * (index + 1));
      }
      const local: number = Math.max(0, second - first);
      for (let axis: number = 0; axis < width; ++axis) {
        // The ordinary reader adds zero rise on the first pass, including to signed zero.
        values[offset + axis] = AutoMovieGeometryCubicPieceOperations.cubicValue(piece, 4 * axis, local) + 0;
        rates[offset + axis] = AutoMovieGeometryCubicPieceOperations.cubicRate(piece, 4 * axis, local);
      }
      return second > first && second < last;
    };
  }
}
