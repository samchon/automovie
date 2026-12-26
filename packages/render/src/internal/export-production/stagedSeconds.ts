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
    const length: number = times[last]! - times[0]!;
    const count: number = repeats?.count ?? 1;
    const jumps: readonly boolean[] = Array.from(times, (_, knot): boolean =>
      knot === 0 || knot === last
        ? repeats !== undefined && jumpsAt(curve, last, 0, repeats.rise)
        : jumpsAt(curve, knot, knot));
    for (let pass: number = 0; pass < count; ++pass)
      for (const [knot, time] of times.entries())
        add(time + pass * length, jumps[knot]!);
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
  for (const { second } of motion.instants) if (second !== null) add(second, false);
  return { keys: inOrder(keys), breaks: inOrder(breaks) };
}

/** Whether the piece that ends at one knot and the piece that begins at another do not meet. */
function jumpsAt(
  { coefficients, times, width }: IAutoMovieStagedCurve,
  ends: number,
  begins: number,
  rise?: Float64Array,
): boolean {
  const t: number = times[ends]! - times[ends - 1]!;
  for (let component: number = 0; component < width; ++component) {
    const at: number = 4 * (width * (ends - 1) + component);
    const left: number = coefficients[at]! +
      t * (coefficients[at + 1]! + t * (coefficients[at + 2]! + t * coefficients[at + 3]!));
    const right: number = coefficients[4 * (width * begins + component)]! +
      (rise?.[component] ?? 0);
    if (Math.fround(left) !== Math.fround(right)) return true;
  }
  return false;
}

function inOrder(seconds: ReadonlySet<number>): readonly number[] {
  return [...seconds].sort((a, b): number => a - b);
}
