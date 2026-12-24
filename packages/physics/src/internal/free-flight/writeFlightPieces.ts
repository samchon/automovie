import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";

import { writeAttitude } from "../influence/writeAttitude";
import type { IFlightBody } from "./IFlightBody";
import type { IFlightPieces } from "./IFlightPieces";
import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";

/** Greatest turn of one piece, radians. Beyond it a cubic quaternion loses its length. */
const WIDEST: number = (2 * Math.PI) / 3;

/** Shortest piece as a share of the whole. */
const SHORTEST: number = 1 / 1_073_741_824;

/**
 * Write the root of a flying body as cubics, compared with the movement itself.
 *
 * A piece takes the values and the rates of both ends. It is compared at a quarter, the
 * middle and three quarters, and halved while it misses.
 *
 * @param distance Greatest error of the place, metres.
 * @param angle Greatest error of the attitude, radians.
 * @returns `null` when a piece becomes too short.
 */
export function writeFlightPieces(
  body: IFlightBody,
  { start, end, knots, read }: IFlightWay,
  distance: number,
  angle: number,
): IFlightPieces | null {
  const shape: Float64Array = new Float64Array(15);
  const turn: Float64Array = new Float64Array(9);
  /** Place, attitude and both rates of the root, 14 numbers. */
  const take = (second: number): Float64Array => {
    const state: Float64Array = new Float64Array(STATE);
    read(second, state);
    body.read(second, shape);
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
  const times: number[] = [start];
  const pieces: Float64Array[] = [];
  const marks: readonly number[] = [
    start,
    ...knots.filter((knot) => knot > start && knot < end),
    end,
  ];
  const open: [number, number][] = marks.slice(1).map((
    to,
    index,
  ): [number, number] => [marks[index], to]).reverse();
  let [worst, twist]: [number, number] = [0, 0];
  let side: Float64Array | null = null;
  for (;;) {
    const piece: [number, number] | undefined = open.pop();
    if (!piece) break;
    const [from, to] = piece;
    const length: number = to - from;
    const [first, last]: [Float64Array, Float64Array] = [
      take(from),
      take(to === end ? to : Math3.adjacentFloat64(to, false)),
    ];
    // Both signs of a quaternion are one attitude. The curve stays on one side.
    const flip = (one: Float64Array, other: Float64Array): void => {
      if (
        one[3] * other[3] + one[4] * other[4] + one[5] * other[5] + one[6] * other[6] >=
        0
      )
        return;
      for (const k of [3, 4, 5, 6, 10, 11, 12, 13]) one[k] = -one[k];
    };
    if (side) flip(first, side);
    flip(last, first);
    const written: Float64Array = new Float64Array(28);
    for (let k: number = 0; k < 7; ++k)
      Cubic.writeCubicPiece(written, 4 * k, length, first[k], first[7 + k], last[k], last[7 + k]);
    let [far, wide]: [number, number] = [0, 0];
    for (const share of [1 / 4, 1 / 2, 3 / 4]) {
      const actual: Float64Array = take(from + share * length);
      const own: Float64Array = Float64Array.from({ length: 7 }, (_, k) =>
        Cubic.cubicValue(written, 4 * k, share * length),
      );
      far =
        Math.max(far, Math.sqrt((own[0] - actual[0]) ** 2 + (own[1] - actual[1]) ** 2 + (own[2] - actual[2]) ** 2));
      const [ax, ay, az, aw]: [number, number, number, number] = [
        actual[3],
        actual[4],
        actual[5],
        actual[6],
      ];
      const [bx, by, bz, bw]: [number, number, number, number] = [
        own[3],
        own[4],
        own[5],
        own[6],
      ];
      const off: number = Math.sqrt(
        (aw * bx - bw * ax - (ay * bz - az * by)) ** 2 + (aw * by - bw * ay - (az * bx - ax * bz)) ** 2 + (aw * bz - bw * az - (ax * by - ay * bx)) ** 2,
      );
      wide =
        Math.max(wide, 2 * Math3.atan2(off, Math.abs(ax * bx + ay * by + az * bz + aw * bw)));
    }
    const turns: number = 2 *
      Math.max(...[first, last].map((one) => Math.sqrt(one[10] ** 2 + one[11] ** 2 + one[12] ** 2 + one[13] ** 2))) *
      length;
    if (far > distance || wide > angle || turns > WIDEST) {
      if (length < SHORTEST * (end - start)) return null;
      open.push([from + length / 2, to], [from, from + length / 2]);
      continue;
    }
    [worst, twist] = [Math.max(worst, far), Math.max(twist, wide)];
    side = last;
    times.push(to);
    pieces.push(written);
  }
  const seconds: Float64Array = Float64Array.from(times);
  const gather = (at: number, count: number): Float64Array => {
    const out: Float64Array = new Float64Array(4 * count * pieces.length);
    for (const [index, one] of pieces.entries())
      out.set(one.subarray(4 * at, 4 * (at + count)), 4 * count * index);
    return out;
  };
  return {
    place: {
      kind: "place",
      width: 3,
      times: seconds,
      coefficients: gather(0, 3),
    },
    attitude: {
      kind: "attitude",
      width: 4,
      times: seconds,
      coefficients: gather(3, 4),
    },
    distance: worst,
    angle: twist,
  };
}
