import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { writeAttitude } from "../influence/writeAttitude";
import type { IFlightBody } from "./IFlightBody";
import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";
import { cutWay } from "./cutWay";
import { listRateJumps } from "./listRateJumps";

/**
 * Write the root of a flying body as cubics.
 *
 * A piece takes the values and the rates of both ends of a part that `cutWay` gives.
 *
 * @param ways Movements of the centre of mass, one behind the other.
 * @param distance Greatest error of the place, metres.
 * @param angle Greatest error of the attitude, radians.
 */
export function writeFlightPieces(
  body: IFlightBody,
  ways: readonly IFlightWay[],
  distance: number,
  angle: number,
): AutoMoviePhysicsInfluencePreparing.IMove {
  const shape: Float64Array = new Float64Array(15);
  if (body.firm) body.read(ways[0].start, shape);
  const turn: Float64Array = new Float64Array(9);
  /** Place, attitude and both rates of the root, 14 numbers. */
  const take = ({ read }: IFlightWay, second: number): Float64Array => {
    const state: Float64Array = new Float64Array(STATE);
    read(second, state);
    if (!body.firm) body.read(second, shape);
    const [, , , x, y, z, w, , , , a, b, c] = state;
    writeAttitude(x, y, z, w, turn, 0);
    const [o, d]: readonly number[][] = [0, 3].map((at) =>
      [0, 1, 2].map(
        (row) => turn[3 * row] * shape[at] + turn[3 * row + 1] * shape[at + 1] + turn[3 * row + 2] * shape[at + 2],
      ),
    );
    return Float64Array.of(
      state[0] - o[0],
      state[1] - o[1],
      state[2] - o[2],
      x,
      y,
      z,
      w,
      state[7] - d[0] - (b * o[2] - c * o[1]),
      state[8] - d[1] - (c * o[0] - a * o[2]),
      state[9] - d[2] - (a * o[1] - b * o[0]),
      (a * w + b * z - c * y) / 2,
      (b * w + c * x - a * z) / 2,
      (c * w + a * y - b * x) / 2,
      -(a * x + b * y + c * z) / 2,
    );
  };
  // Both signs of a quaternion are one attitude. The curve stays on one side.
  const flip = (one: Float64Array, other: Float64Array): void => {
    if (
      one[3] * other[3] + one[4] * other[4] + one[5] * other[5] + one[6] * other[6] <
        0
    )
      for (const k of [3, 4, 5, 6, 10, 11, 12, 13]) one[k] = -one[k];
  };
  const times: number[] = [ways[0].start];
  const pieces: Float64Array[] = [];
  let side: Float64Array | null = null;
  for (const way of ways) {
    const cuts = cutWay(body, way, distance, angle, body.firm ? shape : undefined);
    const jumping: readonly number[] = listRateJumps(body, way);
    let knot = 0;
    let next: Float64Array | null = null;
    for (const [index, to] of cuts.entries()) {
      if (index === 0) continue;
      const from: number = cuts[index - 1];
      const first: Float64Array = next ?? take(way, from);
      // At a jump the rates of the piece before it count, and the piece behind it reads its own.
      while (knot < jumping.length && jumping[knot]! < to) ++knot;
      const jumps = jumping[knot] === to;
      const last: Float64Array = take(
        way,
        jumps ? AutoMovieGeometryMath.adjacentFloat64(to, false) : to,
      );
      next = jumps ? null : last;
      if (side) flip(first, side);
      flip(last, first);
      const written: Float64Array = new Float64Array(28);
      for (let k: number = 0; k < 7; ++k)
        AutoMovieGeometryCubicPieceOperations.writeCubicPiece(written, 4 * k, to - from, first[k], first[7 + k], last[k], last[7 + k]);
      side = last;
      times.push(to);
      pieces.push(written);
    }
  }
  const gather = (
    kind: "place" | "attitude",
    at: number,
    width: 3 | 4,
  ): IAutoMovieStagedCurve => {
    const coefficients: Float64Array = new Float64Array(
      4 * width * pieces.length,
    );
    for (const [index, one] of pieces.entries())
      coefficients.set(one.subarray(4 * at, 4 * (at + width)), 4 * width * index);
    return { kind, width, times: Float64Array.from(times), coefficients };
  };
  return { place: gather("place", 0, 3), attitude: gather("attitude", 3, 4) };
}
