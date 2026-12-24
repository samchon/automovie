import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { listFrameSeconds } from "../influence/listFrameSeconds";
import type { ITargetPiece } from "./ITargetPiece";

/** List the pieces of a place from a second on. Behind its last one it stands still. */
export function listTargetPieces(
  curve: IAutoMovieStagedCurve,
  begin: number,
): readonly ITargetPiece[] {
  const knots: readonly number[] = [
    begin,
    ...[...new Set(listFrameSeconds(curve))].filter((second) => second > begin).sort((
      a,
      b,
    ) => a - b),
  ];
  const read = (
    second: number,
    side: "left" | "right",
  ): readonly [Float64Array, Float64Array] => {
    const [value, rate]: [Float64Array, Float64Array] = [
      new Float64Array(3),
      new Float64Array(3),
    ];
    Cubic.readStagedCurve(curve, second, side, value, rate);
    return [value, rate];
  };
  return knots.map((from, index) => {
    const to: number = index + 1 < knots.length ? knots[index + 1] : Infinity;
    const [value, rate] = read(from, "right");
    if (to === Infinity)
      return { from: from - begin, to, place: [[value[0]], [value[1]], [value[2]]] };
    const [last, leave] = read(to, "left");
    const out: Float64Array = new Float64Array(12);
    for (let axis: number = 0; axis < 3; ++axis)
      Cubic.writeCubicPiece(out, 4 * axis, to - from, value[axis], rate[axis], last[axis], leave[axis]);
    return {
      from: from - begin,
      to: to - begin,
      place: [
        [...out.subarray(0, 4)],
        [...out.subarray(4, 8)],
        [...out.subarray(8, 12)],
      ],
    };
  });
}
