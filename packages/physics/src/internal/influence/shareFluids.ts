import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import { findGreatest } from "./findGreatest";
import { listFrameSeconds } from "./listFrameSeconds";
import { readMoveFrame } from "./readMoveFrame";

/** Greatest slope between two surfaces that count as one plane, radians. */
const SLOPE: number = 1 / 1_048_576;

/**
 * Give each fluid around one body the times in which it alone fills its place.
 *
 * Two that fill all space meet always. Two that end at a surface do unless one lies above the
 * other, with its surface turned over. Where two meet, the one that is stated first stays.
 *
 * @param interval The time that is asked. Beyond it nothing is compared.
 * @param shared Whether both reach something of the body together. Two that do not never meet.
 * @param tell Told of each pair with its common time, and whether it is known that they meet.
 *   It is not where a link carries a surface, or where one is told at each call. Then both act.
 * @returns The times of each fluid, none when another one always takes its place.
 */
export function shareFluids(
  fluids: readonly AutoMoviePhysicsInfluencePreparing.ILaw.IFluid[],
  interval: IAutoMovieMotionInterval,
  shared: (
    first: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid,
    other: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid,
  ) => boolean,
  tell: (
    first: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid,
    other: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid,
    common: IAutoMovieMotionInterval,
    known: boolean,
  ) => void,
): readonly (readonly IAutoMovieMotionInterval[])[] {
  const shares: (readonly IAutoMovieMotionInterval[])[] = [];
  for (const [index, other] of fluids.entries()) {
    let left: readonly IAutoMovieMotionInterval[] = [other.during];
    for (const [before, first] of fluids.slice(0, index).entries())
      for (const { start: from, end: to } of shares[before]) {
        const common: IAutoMovieMotionInterval = {
          start: Math.max(from, other.during.start),
          end: Math.min(to, other.during.end),
        };
        const [start, end]: [number, number] = [
          Math.max(common.start, interval.start),
          Math.min(common.end, interval.end),
        ];
        if (
          common.start >= common.end ||
          start > end ||
          first.bounded !== other.bounded ||
          !shared(first, other)
        )
          continue;
        const [a, b]: [AutoMoviePhysicsInfluencePreparing.IFrame, AutoMoviePhysicsInfluencePreparing.IFrame] = [
          first.surface,
          other.surface,
        ];
        if (first.bounded) {
          if (a.type !== "moves" || b.type !== "moves") {
            tell(first, other, common, false);
            continue;
          }
          if (!meet(a.move, b.move, start, end)) continue;
        }
        tell(first, other, common, true);
        left = left.flatMap((piece) => [
          { start: piece.start, end: Math.min(piece.end, common.start) }, { start: Math.max(piece.start, common.end), end: piece.end },
        ].filter((one) => one.start < one.end));
      }
    shares.push(left);
  }
  return shares;
}

/**
 * Parts of a stretch in which both surfaces are cubics. How far one is above the other has the
 * sign of a polynomial of the ninth degree there, which turns at most eight times.
 */
const PARTS: number = 16;

/** Tell whether two fluids below their surfaces share a place at some second. */
function meet(
  a: AutoMoviePhysicsInfluencePreparing.IMove,
  b: AutoMoviePhysicsInfluencePreparing.IMove,
  start: number,
  end: number,
): boolean {
  const [p, q]: [Float64Array, Float64Array] = [
    new Float64Array(FRAME),
    new Float64Array(FRAME),
  ];
  /** Above 0 where they are not turned against each other. */
  const turned = (second: number): number => {
    readMoveFrame(a, second, p, 0);
    readMoveFrame(b, second, q, 0);
    const [x, y, z]: [number, number, number] = [
      p[4] + q[4],
      p[7] + q[7],
      p[10] + q[10],
    ];
    return Math.sqrt(x * x + y * y + z * z) - SLOPE;
  };
  /** Above 0 where one reaches into the other. */
  const reaches = (second: number): number => {
    readMoveFrame(a, second, p, 0);
    readMoveFrame(b, second, q, 0);
    const over: number = (p[0] -
      q[0]) * p[4] +
      (p[1] -
      q[1]) * p[7] +
      (p[2] -
      q[2]) * p[10];
    const far: number = Math.max(
      1,
      Math.abs(p[0] - q[0]),
      Math.abs(p[1] - q[1]),
      Math.abs(p[2] - q[2]),
    );
    return over / far - SLOPE;
  };
  const knots: readonly number[] = [...new Set([start, end, ...[a, b].flatMap(listFrameSeconds).filter((
    second,
  ) => second > start && second < end)])]
    .filter(Number.isFinite).sort((one, two) => one - two);
  // Each has a greatest value of its own. The greater of both could stay even and hide that of the other.
  return [turned, reaches].some((shared) => knots.length === 0 ? shared(0) > 0 : shared(knots[0]) > 0 || knots.slice(1).some((
    to,
    index,
  ) => {
    const from: number = knots[index];
    const seconds: readonly number[] = Array.from({ length: PARTS + 1 }, (
      _,
      part,
    ) => from + ((to - from) * part) / PARTS);
    const values: readonly number[] = seconds.map(shared);
    return values.some((value, k) => value > 0 || (k > 0 && k < PARTS && value > values[k - 1] && value >= values[k + 1]
      && shared(findGreatest(shared, seconds[k - 1], seconds[k + 1], 0)) > 0));
  }));
}
