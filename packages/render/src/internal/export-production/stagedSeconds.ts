import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { IStagedSeconds } from "./IStagedSeconds";

/**
 * Every second at which the law of the movement of one body can change: the knots of
 * the curves that place it and turn its joints in every pass, the ends of what places it,
 * when it comes and goes, when a link comes off, and the declared moments. Both ends of the
 * interval are among them.
 *
 * A held body moves with its holder, so those of its holders count too. The curves of
 * another body do not: between two knots of its own every curve is one cubic.
 *
 * It can jump where something else begins to place it and at a knot whose two pieces do
 * not meet in the single precision of a file.
 */
export function stagedSeconds(
  motion: IAutoMovieStagedMotion,
  body: number,
  { start, end }: IAutoMovieMotionInterval,
): IStagedSeconds {
  const keys: Set<number> = new Set([start, end]);
  const breaks: Set<number> = new Set();
  function add(second: number, jumps: boolean): void {
    if (jumps && second >= start && second <= end) breaks.add(second);
    if (second > start && second < end) keys.add(second);
  }
  const read: Set<number> = new Set();
  function addCurve(number: number): void {
    if (number < 0 || read.has(number)) return;
    read.add(number);
    const curve: IAutoMovieStagedCurve = motion.curves[number]!;
    const { times, repeats } = curve;
    const last: number = times.length - 1;
    const count: number = repeats?.count ?? 1;
    const first: number = lowerBound(
      count,
      (pass) => AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, last, pass) >= start,
    );
    // The rounded end of one pass and the next beginning can be distinct keys.
    for (let pass: number = first; pass < count; ++pass) {
      if (AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, 0, pass) > end) break;
      const from: number = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, 0, pass) < start
        ? lowerBound(
            times.length,
            (knot) => AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, knot, pass) >= start,
          )
        : 0;
      for (let knot: number = from; knot <= last; ++knot) {
        const second: number = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, knot, pass);
        if (second > end) break;
        // At a joint between passes the next beginning owns the change.
        // A rise can make even a previously invisible difference visible.
        const joins: boolean = knot < last && (knot !== 0 || pass !== 0);
        add(second, joins && jumpsAt(curve, knot, pass, second));
      }
    }
  }
  const movers: Set<number> = new Set([body]);
  for (const number of movers) {
    const { coordinates, exists, opened = [], parted = [], placements } = motion.bodies[number]!;
    coordinates.forEach(addCurve);
    for (const { attitude, interval, place } of [...placements, ...parted]) {
      addCurve(place);
      addCurve(attitude);
      add(interval.start, true);
      add(interval.end, true);
    }
    for (const interval of exists) {
      add(interval.start, true);
      add(interval.end, true);
    }
    for (const { second } of opened) add(second, true);
    for (const placement of placements)
      if (placement.type === "held") movers.add(placement.body);
  }
  for (const { second } of motion.instants)
    if (second !== null) add(second, false);
  return { keys: inOrder(keys), breaks: inOrder(breaks) };
}

/** First index satisfying an increasing predicate, or the length. */
function lowerBound(
  length: number,
  reached: (index: number) => boolean,
): number {
  let low: number = 0;
  let high: number = length;
  while (low < high) {
    const middle: number = low + Math.floor((high - low) / 2);
    if (reached(middle)) high = middle;
    else low = middle + 1;
  }
  return low;
}

/** Compare the actual two pieces on the clock on which the motion is read. */
function jumpsAt(
  { coefficients, times, width, repeats }: IAutoMovieStagedCurve,
  knot: number,
  pass: number,
  second: number,
): boolean {
  const piece: number = knot === 0 ? times.length - 2 : knot - 1;
  const previous: number = knot === 0 ? pass - 1 : pass;
  const t: number = second - AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, piece, previous);
  for (let component: number = 0; component < width; ++component) {
    const rise: number = repeats?.rise[component] ?? 0;
    const left: number = AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 4 * (width * piece + component), t) +
      previous * rise;
    const right: number = coefficients[4 *
      (width * knot +
      component)]! +
      pass * rise;
    if (Math.fround(left) !== Math.fround(right)) return true;
  }
  return false;
}

function inOrder(seconds: ReadonlySet<number>): readonly number[] {
  return [...seconds].sort((a, b): number => a - b);
}
