import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";

/** Share of the tolerance that a point may move while it rests. */
const MOVES: number = 1 / 10;

/** Seconds over which it is watched. With a tolerance of 5 mm a slower creep is below 1 mm each second. */
const WATCHED: number = 1 / 2;

/**
 * Note where everything has stayed, and tell whether it rests.
 *
 * Of a rigid body no point may have moved farther, a turn included.
 *
 * @param second Second of the state.
 */
export function watchRest({ distance, rigids: bodies }: ILooseCase, state: ILooseState, second: number): { readonly state: ILooseState; readonly rests: boolean } {
  const { places, rest, rigids, rigidsRest, since } = state;
  function apart(now: Float64Array, then: Float64Array, at: number, count: number): number {
    let square: number = 0;
    for (let k: number = at; k < at + count; ++k) square += (now[k] - then[k]) ** 2;
    return Math.sqrt(square);
  }
  let most: number = 0;
  for (let at: number = 0; at < places.length; at += 3) most = Math.max(most, apart(places, rest, at, 3));
  for (const [number, { reach }] of bodies.entries()) {
    const at: number = STATE * number;
    // The four numbers of a small turn change by half of its angle. Both signs are one attitude.
    const flipped: Float64Array = rigids.map((value) => -value);
    const turned: number = 2 * Math.min(apart(rigids, rigidsRest, at + 3, 4), apart(flipped, rigidsRest, at + 3, 4));
    most = Math.max(most, apart(rigids, rigidsRest, at, 3) + reach * turned);
  }
  if (most > MOVES * distance) return { state: { ...state, rest: places, rigidsRest: rigids, since: second }, rests: false };
  return { state, rests: second - since >= WATCHED };
}
