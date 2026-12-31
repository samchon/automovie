import { AutoMovieGeometryMath } from "@automovie/geometry";

import { STATE } from "../free-flight/STATE";
import { pushBody } from "../free-flight/pushBody";
import { readWays } from "../free-flight/readWays";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFlight } from "./ILooseFlight";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import { boundFlown } from "./boundFlown";
import { countWayWork } from "./countWayWork";
import { listNearPairs } from "./listNearPairs";
import { prepareNearing } from "./prepareNearing";
import { reachesOthers } from "./reachesOthers";
import { readMomenta } from "./readMomenta";
import { readMover } from "./readMover";
import { readRigidFrame } from "./readRigidFrame";
import { sampleState } from "./sampleState";
import { tryLooseFlight } from "./tryLooseFlight";
import { turnsEvenly } from "./turnsEvenly";

/**
 * Move free bodies through a stretch in which nothing is near them, each by its flight.
 *
 * Under its weight alone a body runs a parabola and turns evenly, where small steps would turn a fast one too slowly.
 * Forces that depend on place and speed are followed from picture to picture.
 *
 * Small steps go on from its end when something comes near, and look back over nothing.
 *
 * @param given The state before any impulse at the start of the frame.
 * @param budget Operations that are left. They are counted down.
 * @returns `null` when a body is joined to something, may meet something in this time, has a tie that gives
 *   way in it. Then the stretch is stepped.
 */
export function flyFrame(
  one: ILooseCase,
  span: ILooseSpan,
  given: ILooseState,
  start: number,
  end: number,
  budget: { left: number },
  drift?: ILooseFlight["drift"],
): ILooseFrame | null {
  const { masses, rigids, joints, solids, movers, carriers } = one;
  if (
    rigids.length === 0 ||
    masses.length > 0 ||
    joints.some(({ off }) => off === null) ||
    rigids.some(({ watch }) => watch) ||
    span.system.holds.some((node) => node >= 0)
  )
    return null;
  const cost: number = countWayWork(span.meets.length, rigids.length, 0);
  if (budget.left < cost) return null;
  // A free impulse changes the outgoing rate before flight and before the
  // swept contact test. Keep the incoming state intact for a coupled solve.
  let from: ILooseState = given;
  if (start === span.start && span.pushes.length > 0) {
    const states: Float64Array = given.rigids.slice();
    // prepareSpan groups pushes by rigid in declaration order.
    for (let first: number = 0; first < span.pushes.length;) {
      const { rigid } = span.pushes[first]!;
      const { shape, mass } = rigids[rigid]!;
      const offset: number = STATE * rigid;
      let last: number = first + 1;
      while (last < span.pushes.length && span.pushes[last]!.rigid === rigid) ++last;
      states.set(pushBody(
        { body: shape, mass, outside: span.outside[rigid]! },
        given.rigids.subarray(offset, offset + STATE),
        start,
        span.pushes.slice(first, last).map(({ push }) => push),
      ), offset);
      first = last;
    }
    from = { ...given, rigids: states, momenta: readMomenta(rigids, states, start) };
  }
  if (!turnsEvenly(one, from, start, end)) return null;
  const frames: readonly Float64Array[] = span.meets.length > 0
    ? solids.map(({ rigid, shift }, solid) =>
        rigid < 0
          ? readMover(movers[carriers[solid]], null, start, "right")
          : readRigidFrame(one, from.rigids, rigid, start, shift),
      )
    : [];
  const listed: ReturnType<typeof listNearPairs> | null = span.meets.length > 0
    ? listNearPairs(one, span, from, frames, start, end - start)
    : null;
  if (listed && listed.meets.length > 0) return null;

  const seconds: Set<number> = new Set([end]);
  const flight = tryLooseFlight(one, span, from, start, end, seconds, drift);
  if (!flight) return null;
  const { ways } = flight;
  // The speeds at the begin told what is near. What drives the bodies on the way counts as well.
  if (listed) {
    const nearing: number = prepareNearing(one, from, start, end, { first: 0, last: 0, rigids: true })({
      places: from.places,
      speeds: null,
      rigids: from.rigids,
      flown: ways.map((way, number) => boundFlown(way, rigids[number]!.reach, flight.drift.get(number)?.surface)),
    });
    if (reachesOthers(one, span, from, frames, start, end - start, listed, nearing)) return null;
  }
  const marks: readonly number[] = [...seconds].sort((a, b) => a - b);

  const endStop: number = AutoMovieGeometryMath.adjacentFloat64(end, false);
  const states: ILooseState[] = [];
  for (const second of marks) {
    const now: Float64Array = new Float64Array(from.rigids.length);
    for (let number: number = 0; number < ways.length; ++number)
      readWays(
        ways[number]!,
        second,
        now.subarray(STATE * number, STATE * (number + 1)),
      );
    // A force that jumps at the end belongs to what comes behind it.
    const stop: number = second === end ? endStop : second;
    const momenta: Float64Array = readMomenta(rigids, now, stop);
    states.push({
      ...from,
      rigids: now,
      rigidsBefore: now,
      momenta,
      momentaBefore: momenta,
      step: 0,
      jumped: false,
      spots: [],
      loosed: new Set(),
    });
  }
  budget.left -= cost;
  const steps: readonly ILooseStep[] = states.map((state, at) => ({
    second: marks[at],
    length: marks[at] - (at === 0 ? start : marks[at - 1]),
    state,
    touches: [],
    laps: [],
    unlapped: [],
    hits: [],
    strikes: [],
    loads: [],
    pushes: [],
    left: 0,
    way: 0,
    missed: 0,
    depth: 0,
    parted: [],
    dropped: [],
    snapped: [],
    loosened: [],
    freed: [],
  }));
  return {
    flight,
    start,
    end,
    count: marks.length,
    steps,
    cases: steps.map(() => one),
    cuts: [],
    growth: null,
    one,
    span,
    depth: 0,
    fault: null,
    state: states[states.length - 1],
    states: [
      sampleState(one, from, start, "right"),
      ...steps.map(({ state, second }) => sampleState(one, state, second, "left")),
    ],
  };
}
