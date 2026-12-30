import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseHung } from "./ILooseHung";
import type { ILooseLag } from "./ILooseLag";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { hangPoints } from "./hangPoints";
import { lagFrame } from "./lagFrame";

/**
 * Let everything follow what carries it over one polynomial piece of its movement, where nothing firm is met.
 *
 * A step is compared with two of half its length, at its end and in its middle. Their distance grows with a power of the
 * length, so it tells the length that comes out at the tolerance. A step that misses it is made again with that length,
 * and the next step begins with it. The power is 4, that of a cubic, until two refused steps from one second tell another one.
 *
 * The three steps ask for seven seconds in common, and each of these is read once.
 *
 * @param shortest Seconds below which no step is made again.
 * @param missed Told of a step that misses the tolerance at that length, with its metres.
 * @returns The frames, one behind the other.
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
): readonly ILooseFrame[] {
  const tolerance: number = one.distance;
  const frames: ILooseFrame[] = [];
  let retry: Map<number, ILooseHung> | undefined;
  const hang = (second: number, side: "left" | "right" = "left"): ILooseHung =>
    retry?.get(second) ?? hangPoints(one, lag, span.base(second), second, side);
  let [state, begin, length]: [ILooseState, number, number] = [from, start, end - start];
  let hung: ILooseHung = hang(start, "right");
  let power: number = CUBIC;
  /** The last refused step from this second. */
  let refused: { readonly length: number; readonly error: number } | null = null;
  while (begin < end) {
    const open: number = end - begin;
    const stop: number = length >= open ? end : begin + (2 * length > open ? open / 2 : length);
    const dt: number = stop - begin;
    const mid: number = begin + dt / 2;
    // The thirds of the whole step and those of its halves.
    const sixth = hang(begin + dt / 6);
    const third = hang(begin + dt / 3);
    const half = hang(mid);
    const twoThirds = hang(begin + (2 * dt) / 3);
    const fiveSixths = hang(begin + (5 * dt) / 6);
    const last = hang(stop);
    const whole: ILooseFrame = lagFrame(one, span, lag, [], state, begin, stop, [hung, third!, twoThirds!, last!]);
    const first: ILooseFrame = lagFrame(one, span, lag, [], state, begin, mid, [hung, sixth!, third!, half!]);
    const second: ILooseFrame = lagFrame(one, span, lag, [], first.state, mid, stop, [half!, twoThirds!, fiveSixths!, last!]);
    /** Metres by which the ends differ, and by which the cubic of the whole step misses the middle. */
    let [ends, middles]: [number, number] = [0, 0];
    for (const [k, place] of whole.state.places.entries()) {
      ends = Math.max(ends, Math.abs(place - second.state.places[k]!));
      const cubic: number = (state.places[k]! + place) / 2 +
        (dt * (state.speeds[k]! - whole.state.speeds[k]!)) / 8;
      middles = Math.max(middles, Math.abs(cubic - first.state.places[k]!));
    }
    // The step may miss its end by half of the tolerance, and its middle by all of it.
    const miss: number = Math.max(2 * ends, middles);
    const error: number = miss === 0 ? 0 : miss / tolerance;
    const isShortest: boolean = dt <= shortest * 1.01;
    if (error > 1 && !isShortest) {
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
    if (error > 1) {
      if (Math.max(ends, middles) > tolerance) missed(begin, stop, Math.max(ends, middles));
      frames.push(first, second);
    } else frames.push(whole);
    ({ state } = frames.at(-1)!);
    retry = undefined;
    [begin, hung, refused] = [stop, last, null];
    length = Math.max(shortest, dt * shareOf(error));
  }
  return frames;

  /** By how much of its length a step with this error is to be made longer or shorter. */
  function shareOf(error: number): number {
    return error === 0
      ? GROWS
      : Math.min(GROWS, SAFE * AutoMovieGeometryMath.pow(error, -1 / power));
  }
}

/** Power of the length with which a cubic leaves a smooth way. */
const CUBIC: number = 4;

/** Most by which one step is longer than the one before. */
const GROWS: number = 4;

/** Share of the length that would just come out at the tolerance. */
const SAFE: number = 0.9;
