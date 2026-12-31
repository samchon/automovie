import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import { upperHypot3 } from "../clearance/upperHypot3";
import { boundCurveMotion } from "../influence/boundCurveMotion";
import type { IFlightBody } from "./IFlightBody";

/**
 * Prepare the mass of a body as a function of the second.
 *
 * Between two entries each number is the cubic through both, with the rate of the parabola
 * through its neighbours. Before the first and behind the last entry the shape stays.
 */
export function prepareFlightBody(
  { shape }: Pick<AutoMoviePhysicsFlight.IBody, "shape">,
): IFlightBody {
  const rows: readonly Float64Array[] = shape.map(
    ({ centre, inertia, inner }) =>
      Float64Array.of(
        centre.x,
        centre.y,
        centre.z,
        ...inertia,
        inner.x,
        inner.y,
        inner.z,
      ),
  );
  const last: number = shape.length - 1;
  const slope = (piece: number, k: number): number => (rows[piece +
    1][k] -
    rows[piece][k]) /
    (shape[piece +
    1].second -
    shape[piece].second);
  const rate = (entry: number, k: number): number => {
    if (last === 0) return 0;
    if (entry === 0) return slope(0, k);
    if (entry === last) return slope(last - 1, k);
    const [before, after]: [number, number] = [
      shape[entry].second - shape[entry - 1].second,
      shape[entry + 1].second - shape[entry].second,
    ];
    return (slope(entry - 1, k) * after +
      slope(entry, k) * before) /
      (before +
      after);
  };
  const pieces: readonly Float64Array[] = shape.slice(1).map((
    { second },
    piece,
  ) => {
    const out: Float64Array = new Float64Array(48);
    for (let k: number = 0; k < 12; ++k)
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(out, 4 * k, second - shape[piece].second, rows[piece][k], rate(piece, k), rows[piece + 1][k], rate(piece + 1, k));
    return out;
  });
  const still = (row: Float64Array, out: Float64Array): void => {
    out.set(row.subarray(0, 3), 0);
    out.fill(0, 3, 6);
    out.set(row.subarray(3), 6);
  };
  const times: Float64Array = Float64Array.from(shape, ({ second }) => second);
  const firm: boolean = last === 0 &&
    rows[0].subarray(9).every((value) => value === 0);
  function pieceAt(second: number): number {
    let lo: number = 1;
    let hi: number = last;
    while (lo < hi) {
      const mid: number = (lo + hi) >>> 1;
      if (times[mid]! > second) hi = mid;
      else lo = mid + 1;
    }
    return lo - 1;
  }
  /** Three numbers of each piece alone. */
  const take = (first: number): IAutoMovieStagedCurve => ({
    kind: "place",
    width: 3,
    times,
    coefficients: Float64Array.from(pieces.flatMap((piece) => [...piece.subarray(4 * first, 4 * first + 12)])),
  });
  const centre: IAutoMovieStagedCurve = take(0);
  /** The inertia, with its three products behind the diagonal. */
  const [diagonal, products]: readonly [IAutoMovieStagedCurve, IAutoMovieStagedCurve] = [take(3), take(6)];
  return {
    firm,
    cubicCentre: true,
    stands: () => firm,
    seconds: last === 0 ? [] : [...times],
    boundCentre: (from, to) => {
      let [speed, acceleration]: [number, number] = [0, 0];
      // Outside the table it is still.
      let at: number = last === 0 ? to : Math.max(from, times[0]!);
      const until: number = Math.min(to, times[last]!);
      while (at < until) {
        const end: number = Math.min(until, times[pieceAt(at) + 1]!);
        const own: ReturnType<typeof boundCurveMotion> = boundCurveMotion(centre, at, end);
        speed = Math.max(speed, own.speed);
        acceleration = Math.max(acceleration, own.acceleration);
        at = end;
      }
      return { speed, acceleration };
    },
    boundRates: (from, to) => {
      // Outside the table it is still.
      if (last === 0 || from < times[0]! || from >= times[last]!) return { centre: [0, 0, 0], inertia: [0, 0] };
      const [moved, axes, crossed]: readonly ReturnType<typeof boundCurveMotion>[] = [centre, diagonal, products]
        .map((curve) => boundCurveMotion(curve, from, to));
      return {
        centre: [moved!.speed, moved!.acceleration / 2, moved!.cubic],
        // Each product stands on both sides of the diagonal.
        inertia: [
          upperHypot3(axes!.speed, crossed!.speed, crossed!.speed),
          upperHypot3(axes!.acceleration, crossed!.acceleration, crossed!.acceleration) / 2,
        ],
      };
    },
    read: (second, out, side = "right"): void => {
      if (last === 0 || second < times[0]! || (side === "left" && second === times[0]))
        return still(rows[0]!, out);
      if (second >= times[last]!) {
        // Both sides have exactly the stated position. Evaluating the
        // last cubic at its far end can lose that value to cancellation.
        still(rows[last]!, out);
        if (side === "left" && second === times[last])
          for (let axis = 0; axis < 3; ++axis) out[axis + 3] = slope(last - 1, axis);
        return;
      }
      const piece = pieceAt(second);
      const seconds: number = second - times[piece]!;
      const coeffs: Float64Array = pieces[piece]!;
      for (let k: number = 0; k < 12; ++k) {
        out[k < 3 ? k : k + 3] = AutoMovieGeometryCubicPieceOperations.cubicValue(coeffs, 4 * k, seconds);
        if (k < 3) out[k + 3] = AutoMovieGeometryCubicPieceOperations.cubicRate(coeffs, 4 * k, seconds);
      }
    },
  };
}
