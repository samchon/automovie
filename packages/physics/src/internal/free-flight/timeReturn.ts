import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";
import { extendWays } from "./extendWays";
import { finalPull } from "./finalPull";
import { flightSearch } from "./flightSearch";

/**
 * Find how long a body that rises takes to fall back to the height of its begin.
 *
 * In each of its parts the pull is constant, so its height is a parabola of the second there, whose first way back is a formula. A
 * flight that ends above its begin is followed on for twice its time, and so on.
 *
 * @param flown Movements behind each other from the begin on, one at least.
 * @param up Unit direction against the weight.
 * @returns The seconds after the begin, and the movements up to the one in which it is back. `null` where it does not rise at
 *   first, and where it is not back after all of the tries.
 */
export function timeReturn(
  given: Parameters<typeof extendWays>[0],
  flown: readonly IFlightWay[],
  up: IAutoMovieVector3,
): { readonly seconds: number; readonly ways: readonly IFlightWay[] } | null {
  const state: Float64Array = new Float64Array(STATE);
  /** The height above the origin, and the speed at which it rises. */
  const read = (way: IFlightWay, second: number, side: "left" | "right"): readonly [number, number] => {
    way.read(second, state, side);
    return [
      AutoMovieGeometryVector3.dot({ x: state[0]!, y: state[1]!, z: state[2]! }, up),
      AutoMovieGeometryVector3.dot({ x: state[7]!, y: state[8]!, z: state[9]! }, up),
    ];
  };
  const begin: number = flown[0]!.start;
  const [ground, leaves]: readonly [number, number] = read(flown[0]!, begin, "right");
  if (leaves <= 0) return null;
  let ways: readonly IFlightWay[] = flown;
  let at: number = 0;
  const trial = flown[flown.length - 1]!.end - begin;
  const { pending, horizon } = flightSearch(given.outside, trial, begin);
  let final = false;
  for (;;) {
    for (; at < ways.length; ++at) {
      const way: IFlightWay = ways[at]!;
      const [place, rises]: readonly [number, number] = read(way, way.start, "right");
      const [, arrives]: readonly [number, number] = read(way, way.end, "left");
      const length: number = way.end - way.start;
      const after: number = findZero(at > 0 ? place - ground : 0, rises, (arrives - rises) / length);
      if (after <= length) return { seconds: way.start + after - begin, ways: ways.slice(0, at + 1) };
    }
    const last = ways[ways.length - 1]!;
    const end = last.end;
    if (final) return null;
    // At a push the incoming velocity is not yet the initial velocity
    // of the tail. Follow that event once before solving the parabola.
    const push = end === pending && given.outside?.pushes.some(({ second }) => second === end);
    const pull = end >= pending && !push && finalPull(given, end);
    let next = Math.min(horizon, end + (end - begin));
    if (end < pending) next = Math.min(next, pending);
    if (pull) {
      const [place, rises] = read(last, end, "left");
      const after = findZero(place - ground, rises, AutoMovieGeometryVector3.dot(pull, up));
      // Keep a point beyond the crossing for the independent height test.
      next = end + after + trial;
      final = true;
    }
    // A missing root or an overflowing duration cannot extend the flight.
    if (next > end && next < Infinity) ways = extendWays(given, ways, next);
    else return null;
  }
}

/**
 * Find the first time at which a height on a parabola falls to 0.
 *
 * Each of both forms of the root adds numbers of one sign, so nothing cancels.
 *
 * @param height At time 0. A rounded one below 0 is back at once.
 * @param rises Speed at time 0.
 * @param pull Acceleration.
 * @returns Infinity where it never does.
 */
function findZero(height: number, rises: number, pull: number): number {
  const square: number = rises * rises - 2 * pull * height;
  if (rises > 0) return pull < 0 ? (rises + Math.sqrt(square)) / -pull : Infinity;
  if (height <= 0) return 0;
  if (square < 0) return Infinity;
  const sum: number = Math.sqrt(square) - rises;
  return sum > 0 ? (2 * height) / sum : Infinity;
}
