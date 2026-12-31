import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { turnInto } from "../influence/turnInto";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseLag } from "./ILooseLag";
import type { ILooseState } from "./ILooseState";
import { courseOfLag } from "./courseOfLag";
import { createState } from "./createState";
import { hangThirds } from "./hangThirds";
import { isHeld } from "./isHeld";
import { keepPace } from "./keepPace";
import { keepWays } from "./keepWays";
import { layBases } from "./layBases";
import { layStart } from "./layStart";
import { measurePair } from "./measurePair";
import { prepareRootReads } from "./prepareRootReads";
import { readBase } from "./readBase";
import { unpackMemory } from "./unpackMemory";

/**
 * Lay the state at the begin.
 *
 * What nobody gives a state hangs as if it had come to rest beside what carries it, and goes with that. A part that nothing
 * holds keeps the shape of the state that it is given.
 *
 * @param length Seconds of the first frame, over which its first speed is read.
 * @returns The state, and whether it goes on from a request whose touches count.
 */
export function beginLag(
  one: ILooseCase,
  lag: ILooseLag,
  start: AutoMoviePhysicsLooseSimulation.IProps["start"],
  length: number,
): { readonly state: ILooseState; readonly goesOn: boolean; readonly freshMatters: ReadonlySet<number> } {
  if (start !== "settled" && !("type" in start)) {
    const { state, begins, fresh } = unpackMemory(one, start);
    const bases: Float64Array = begins || fresh.matters.size > 0
      ? keepShapes(one, state, begins ? null : fresh.matters)
      : state.bases;
    return {
      state: bases === state.bases ? state : { ...state, bases },
      goesOn: !begins,
      freshMatters: fresh.matters,
    };
  }
  const { start: second } = one.props.interval;
  const bases: Float64Array = layBases(one, second);
  const base = (at: number): Float64Array => readBase(one, bases, at);
  const state: ILooseState = createState(
    one,
    layStart(one, second),
    second,
    bases,
  );
  const { from: places, speeds, leads } = courseOfLag(
    length,
    hangThirds(one, lag, base, second, second + length),
  );
  const [laid, later]: readonly [Float64Array, Float64Array] = [base(second), base(second + length)];
  keepWays(lag, places, laid);
  for (const { point } of one.ties) speeds.set(leads.subarray(3 * point, 3 * point + 3), 3 * point);
  // From the points that hold outwards, so that no distance changes at once.
  for (const { point, parent } of lag.points)
    if (point !== parent)
      keepPace(places, speeds, point, parent, laid === later ? 0 : (measurePair(later, point, parent) - measurePair(laid, point, parent)) / length);
  return {
    state: {
      ...state,
      places,
      speeds,
      before: places,
      past: speeds,
      rest: places,
    },
    goesOn: false,
    freshMatters: new Set<number>(),
  };
}

/** Take the places of what nothing holds as its shape from now on, in the axes of the root of its body. */
function keepShapes(
  one: ILooseCase,
  { bases, places, rigids }: ILooseState,
  only: ReadonlySet<number> | null,
): Float64Array {
  const kept: Float64Array = bases.slice();
  const rootOf: (index: number) => Float64Array | null = prepareRootReads(one, rigids, one.props.interval.start, "right");
  for (
    const [number, { index, declared, first, count }] of
    one.matters.entries()
  ) {
    if (only !== null && !only.has(number)) continue;
    if (isHeld(declared)) continue;
    const root: Float64Array | null = rootOf(index);
    if (root === null) continue;
    for (let at: number = 3 * first; at < 3 * (first + count); at += 3)
      kept.set(turnInto(root, 0, places[at] - root[0], places[at + 1] - root[1], places[at + 2] - root[2]), at);
  }
  return kept;
}
