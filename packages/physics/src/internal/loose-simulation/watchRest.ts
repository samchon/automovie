import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { MOVES } from "./MOVES";
import { measureApart } from "./measureApart";

/** Seconds over which it is watched. */
const WATCHED: number = 1 / 2;

/**
 * Note where everything has stayed, and tell whether it has stayed long enough to rest.
 *
 * Of a rigid body no point may have moved farther, a turn included.
 *
 * @param second Second of the state.
 */
export function watchRest(
  one: ILooseCase,
  state: ILooseState,
  second: number,
): { readonly state: ILooseState; readonly rests: boolean } {
  const { places, rest, rigids, rigidsRest, since } = state;
  if (
    measureApart(one, state, { places: rest, rigids: rigidsRest }) >
    MOVES * one.distance
  )
    return { state: { ...state, rest: places, rigidsRest: rigids, since: second }, rests: false };
  return { state, rests: second - since >= WATCHED };
}
