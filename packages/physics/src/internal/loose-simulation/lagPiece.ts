import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ILagCourse } from "./ILagCourse";
import type { ILagMiss } from "./ILagMiss";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseHung } from "./ILooseHung";
import type { ILooseLag } from "./ILooseLag";
import type { ILooseLagged } from "./ILooseLagged";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { courseOfLag } from "./courseOfLag";
import { hangPoints } from "./hangPoints";
import type { hangThirds } from "./hangThirds";
import { lagParts } from "./lagParts";

/**
 * Let everything follow what carries it over one polynomial piece of its movement.
 *
 * A step is compared with two of half its length, at its end and in its middle. Their distance grows with a power of the
 * length, so it tells the length that comes out at the tolerance. A step that misses it is made again with that length,
 * and the next step begins with it. The power is 4, that of a cubic, until two refused steps from one second tell another one.
 *
 * The three steps ask for seven seconds in common, and each of these is read once. They meet no solid. Beside solids an
 * accepted step is made with them behind that, from the same readings.
 *
 * That comparison looks only at the seconds that it reads. So a step that passes it is bounded between them too, with the
 * distances between points. These ask for shorter times than the readings do, so the step is solved in parts that share its
 * readings. It is made again where the bound still misses the tolerance. A bound that does not come below it in a few tries, or
 * at all, is told and the step stays. That bound holds for each part from the state at its begin. What the parts of a step add up
 * to is compared with twice as many of them, and `carry` is told of each accepted part, so that it can bound what all of them add
 * up to since the begin. Neither asks for a reading.
 *
 * @param shortest Seconds below which no step is made again.
 * @param missed Told of a step that misses the tolerance at that length, with its metres.
 * @param bound Bounds how far a step can leave the law.
 * @param open Told of a step whose bound misses the tolerance, with that bound.
 * @param carry Told of each accepted part in its order, with the state at its begin and its bound. That is `null` where a solid
 *   changed the way of a point.
 * @param begun Where all points hang at the begin, where it is read already.
 * @param settle Makes an accepted step beside solids. Absent where nothing firm is met.
 * @returns The frames, one behind the other, and where all points hang at the end.
 * @reference Hairer, Nørsett and Wanner, Solving Ordinary Differential Equations I, 2nd edition, II.4: the
 *   length of the next step from the error of this one.
 */
export function lagPiece(
  one: ILooseCase,
  span: ILooseSpan,
  lag: ILooseLag,
  from: ILooseState,
  start: number,
  end: number,
  shortest: number,
  missed: (begin: number, end: number, metres: number) => void,
  bound: (begin: number, end: number, hung: ReturnType<typeof hangThirds>) => ILagMiss,
  open: (begin: number, end: number, metres: number) => void,
  carry: (miss: ILagMiss | null, from: ILooseState, course: ILagCourse, begin: number, end: number) => void,
  begun: ILooseHung | null = null,
  settle?: (
    from: ILooseState,
    start: number,
    end: number,
    hung: ReturnType<typeof hangThirds>,
    swung?: ILooseLagged,
  ) => readonly ILooseFrame[],
): { readonly frames: readonly ILooseFrame[]; readonly hung: ILooseHung } {
  const tolerance: number = one.distance;
  const frames: ILooseFrame[] = [];
  let retry: Map<number, ILooseHung> | undefined;
  const hang = (second: number, side: "left" | "right" = "left"): ILooseHung =>
    retry?.get(second) ?? hangPoints(one, lag, span.base(second), second, side);
  let [state, begin, length]: [ILooseState, number, number] = [from, start, end - start];
  let hung: ILooseHung = begun ?? hang(start, "right");
  let power: number = CUBIC;
  /** The last refused step from this second. */
  let refused: { readonly length: number; readonly error: number } | null = null;
  /** How often a step from this second was made again for its bound alone. */
  let tries: number = 0;
  /** Parts per second of the last accepted step. The next one begins with half as many and takes more where it needs them. */
  let pace: number = 0;
  while (begin < end) {
    // A rejected comparison and its shorter replacement both read and solve a step.
    one.work?.debit("operations");
    const left: number = end - begin;
    const proposed = length >= left ? end : begin + (2 * length > left ? left / 2 : length);
    const stop = proposed > begin ? proposed : AutoMovieGeometryMath.adjacentFloat64(begin, true);
    const dt: number = stop - begin;
    const mid: number = begin + dt / 2;
    // The thirds of the whole step and those of its halves.
    let incoming: ILooseHung | undefined;
    const sample = (at: number): ILooseHung => {
      if (at <= begin) return hung;
      if (at < stop) return hang(at);
      incoming ??= hang(stop);
      return incoming;
    };
    const sixth = sample(begin + dt / 6);
    const third = sample(begin + dt / 3);
    const half = sample(mid);
    const twoThirds = sample(begin + (2 * dt) / 3);
    const fiveSixths = sample(begin + (5 * dt) / 6);
    const last = sample(stop);
    const thirds: ReturnType<typeof hangThirds> = [hung, third, twoThirds, last];
    if (mid <= begin || mid >= stop) {
      // Consecutive binary64 times admit no two positive half steps.
      // Preserve both endpoints, the contact path and the undecided finding.
      const missing = bound(begin, stop, thirds);
      const whole = lagParts(one, span, lag, state, begin, stop, courseOfLag(dt, thirds), 1, 1, missing);
      open(begin, stop, Infinity);
      take(missing, whole, settle?.(state, begin, stop, thirds, whole.ways[0]));
      [begin, hung, refused, tries] = [stop, last, null, 0];
      retry = undefined;
      continue;
    }
    const [early, late]: readonly ReturnType<typeof hangThirds>[] = [[hung, sixth, third, half], [half, twoThirds, fiveSixths, last]];
    const most: number = settle === undefined ? MOST_PARTS : 1;
    const missing: ILagMiss = bound(begin, stop, thirds);
    const whole: ReturnType<typeof lagParts> = lagParts(
      one, span, lag, state, begin, stop, courseOfLag(dt, thirds),
      Math.max(1, Math.min(most, Math.ceil((dt * pace) / 2))), most, missing,
    );
    const count: number = whole.frames.length;
    // The halves take as many parts each, so they also tell what the parts of the whole step add up to.
    const [begins, goesOn]: readonly ILagCourse[] = [courseOfLag(mid - begin, early!), courseOfLag(stop - mid, late!)];
    let first: ReturnType<typeof lagParts> = lagParts(one, span, lag, state, begin, mid, begins!, count);
    let second: ReturnType<typeof lagParts> = lagParts(one, span, lag, first.frames.at(-1)!.state, mid, stop, goesOn!, count);
    const [ended, middle, other]: readonly Float64Array[] =
      [whole.frames.at(-1)!.state.places, middleOf(whole.frames), first.frames.at(-1)!.state.places];
    /** Metres by which the ends differ, and by which the whole step misses the middle. */
    let [ends, middles]: [number, number] = [0, 0];
    for (const [k, place] of second.frames.at(-1)!.state.places.entries()) {
      ends = Math.max(ends, Math.abs(place - ended![k]!));
      middles = Math.max(middles, Math.abs(middle![k]! - other![k]!));
    }
    // The step may miss its end by half of the tolerance, and its middle by all of it.
    const miss: number = Math.max(2 * ends, middles);
    const estimate: number = miss === 0 ? 0 : miss / tolerance;
    const isShortest: boolean = dt <= shortest * 1.01;
    const isHalved: boolean = estimate > 1;
    let proved: number = 0;
    /** The bounds of the halves, which are asked for where these are taken. */
    let [near, far]: [ILagMiss, ILagMiss] = [missing, missing];
    if (!isHalved) proved = Math.max(missing.held, whole.metres);
    else if (isShortest) {
      [near, far] = [bound(begin, mid, early!), bound(mid, stop, late!)];
      first = lagParts(one, span, lag, state, begin, mid, begins!, count, most, near);
      second = lagParts(one, span, lag, first.frames.at(-1)!.state, mid, stop, goesOn!, count, most, far);
      proved = Math.max(near.held, first.metres, far.held, second.metres);
    }
    /** The bound tells a length only where there is one. */
    const error: number = proved === 0 || proved === Infinity ? estimate : Math.max(estimate, proved / tolerance);
    if (error > 1 && !isShortest && (isHalved || tries < MOST_TRIES)) {
      if (!isHalved) ++tries;
      if (refused !== null && refused.error > error)
        power = Math.min(CUBIC, Math.max(1, AutoMovieGeometryMath.log(refused.error / error) / AutoMovieGeometryMath.log(refused.length / dt)));
      // Retain only this rejected step. A shortened step may land exactly on
      // one of its interior samples, all taken on the same side of the knot.
      retry ??= new Map();
      retry.clear();
      retry.set(begin + dt / 6, sixth);
      retry.set(begin + dt / 3, third);
      retry.set(mid, half);
      retry.set(begin + (2 * dt) / 3, twoThirds);
      retry.set(begin + (5 * dt) / 6, fiveSixths);
      retry.set(stop, last);
      refused = { length: dt, error };
      length = Math.max(shortest, dt * shareOf(error));
      continue;
    }
    if (isHalved && Math.max(ends, middles) > tolerance) missed(begin, stop, Math.max(ends, middles));
    if (proved > tolerance) open(begin, stop, proved);
    if (isHalved) {
      take(near, first, settle?.(state, begin, mid, early!));
      take(far, second, settle?.(state, mid, stop, late!));
    } else take(missing, whole, settle?.(state, begin, stop, thirds, whole.ways[0]));
    pace = count / dt;
    retry = undefined;
    [begin, hung, refused, tries] = [stop, last, null, 0];
    // The parts bring their bound to the tolerance whatever the readings miss, so their number tells how long the step may be.
    const strain: number = count > 1 && proved <= tolerance
      ? Math.max(estimate, tolerance > 0 ? missing.held / tolerance : 0, (count / USUAL_PARTS) * (count / USUAL_PARTS))
      : error;
    length = Math.max(shortest, dt * shareOf(strain));
  }
  return { frames, hung };

  /**
   * Take a step, or a half of it.
   *
   * @param made Its parts without solids. Beside solids it has one.
   * @param settled The same beside solids. Its error is known only where these changed nothing.
   */
  function take(miss: ILagMiss, made: ReturnType<typeof lagParts>, settled: readonly ILooseFrame[] = made.frames): void {
    const [free, taken]: readonly [ILooseState, ILooseState] = [made.frames.at(-1)!.state, settled.at(-1)!.state];
    const isFree: boolean = free === taken || (settled.length === 1 && taken.places.every((place, k) => place === free.places[k]));
    if (isFree)
      for (const [part, { start: first, end: last }] of made.frames.entries())
        carry(miss, part === 0 ? state : made.frames[part - 1]!.state, made.courses[part]!, first, last);
    else carry(null, state, made.courses[0]!, settled[0]!.start, settled.at(-1)!.end);
    frames.push(...settled);
    state = taken;
  }

  /** By how much of its length a step with this error is to be made longer or shorter. */
  function shareOf(error: number): number {
    return error === 0
      ? GROWS
      : Math.min(GROWS, SAFE * AutoMovieGeometryMath.pow(error, -1 / power));
  }
}

/** Read where all points are in the middle of a step in equal parts. */
function middleOf(frames: readonly ILooseFrame[]): Float64Array {
  const { start, end, states: [from, to] }: ILooseFrame = frames[Math.floor(frames.length / 2)]!;
  if (frames.length % 2 === 0) return from!.places;
  return from!.places.map((place, k) =>
    (place + to!.places[k]!) / 2 + ((end - start) * (from!.speeds[k]! - to!.speeds[k]!)) / 8);
}

/** Power of the length with which a cubic leaves a smooth way. */
const CUBIC: number = 4;

/**
 * Most times that a step is made again for its bound alone. The first length follows from the power of a cubic and the second one
 * from both bounds, so one more is left for a bound that falls unevenly.
 */
const MOST_TRIES: number = 3;

/**
 * Most parts of one step for the distances between points. Each costs no reading, but its state is kept. A step that asks for
 * more is made again shorter.
 */
const MOST_PARTS: number = 64;

/** Parts at which a step is long enough. Beyond it a longer one saves few readings and asks for shorter parts. */
const USUAL_PARTS: number = 16;

/** Most by which one step is longer than the one before. */
const GROWS: number = 4;

/** Share of the length that would just come out at the tolerance. */
const SAFE: number = 0.9;
