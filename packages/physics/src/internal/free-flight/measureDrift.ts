import { AutoMovieGeometryQuaternion } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";
import { measureApart } from "./measureApart";
import { prepareArc } from "./prepareArc";
import { prepareFlightEvents } from "./prepareFlightEvents";
import { pushBody } from "./pushBody";
import { readPull } from "./readPull";

/**
 * Estimate how far the steps of a free flight carry it off its true way.
 *
 * The same time is followed again with each two steps taken as one. A step misses by the cube of its length, so
 * one over both misses by eight parts where the two miss by two, and the flights differ by three times the error of the
 * finer one. A step without an equal neighbour is halved instead. That takes three quarters off its error, so four
 * times the difference makes it as wrong.
 *
 * It is an estimate and no bound: where a force has a kink within a step, the error falls more slowly than by the
 * cube.
 *
 * @param state About the centre of mass at the begin.
 * @param ways The movements that followed from there, without a touch.
 * @returns The greatest error of the root at their ends, as a multiple of `distance` or `angle`.
 * @reference Hairer, Norsett and Wanner, Solving Ordinary Differential Equations I, section II.4: the
 *   error from two step lengths.
 */
export function measureDrift(
  given: Pick<IFlightCase, "body" | "mass" | "gravity" | "outside" | "sway" | "distance" | "angle" | "work">,
  state: Float64Array,
  ways: readonly IFlightWay[],
): number {
  const { sway } = given;
  const events = prepareFlightEvents(given.outside);
  /** Take one step over all of a time, however stiff the force is. */
  const step = (own: Float64Array, start: number, end: number): Float64Array => {
    const { pull, twist } = readPull(given, own, start, end - start, end - start);
    const next: Float64Array = new Float64Array(STATE);
    prepareArc({ state: own, start, end, pull, twist, sway }).read(end, next);
    return next;
  };
  const fine: Float64Array = new Float64Array(STATE);
  let own: Float64Array = state;
  let most: number = 0;
  for (let at: number = 0; at < ways.length;) {
    const way: IFlightWay = ways[at]!;
    const next: IFlightWay | undefined = ways[at + 1];
    const isPair: boolean = next !== undefined &&
      isEven(way.end - way.start, next.end - next.start) &&
      // A force that jumps between both belongs to neither of them alone.
      events?.until(way.start, next.end) === next.end;
    const last: IFlightWay = isPair ? next! : way;
    const { end } = last;
    const coarse: Float64Array = step(own, way.start, end);
    if (!isPair) {
      const middle: number = way.start + (end - way.start) / 2;
      const halved: Float64Array = step(step(own, way.start, middle), middle, end);
      for (let axis: number = 0; axis < STATE; ++axis)
        coarse[axis] = coarse[axis]! + 4 * (coarse[axis]! - halved[axis]!);
      const { x, y, z, w } = AutoMovieGeometryQuaternion.normalize({ x: coarse[3]!, y: coarse[4]!, z: coarse[5]!, w: coarse[6]! });
      coarse.set([x, y, z, w], 3);
    }
    last.read(end, fine);
    most = Math.max(most, measureApart(given, end, fine, coarse) / 3);
    at += isPair ? 2 : 1;
    const pushes: readonly AutoMoviePhysicsInfluencePreparing.IPush[] = at < ways.length && events
      ? events.pushes(end)
      : [];
    own = pushBody(given, coarse, end, pushes);
  }
  return most;
}

/**
 * Whether two steps are of nearly one length. With three quarters as their least ratio, the difference shows
 * at least 9 tenths of three times their error: `3 r (1 + r) / (1 + r³) = 2.77`.
 */
function isEven(first: number, second: number): boolean {
  return 4 * Math.min(first, second) >= 3 * Math.max(first, second);
}
