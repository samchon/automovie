import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { squared } from "./squared";

/** Measure how far any point is in one state from where it is in another, metres. Of a rigid body a turn counts at its reach. */
export function measureApart(
  { rigids: bodies }: Pick<ILooseCase, "rigids">,
  one: Pick<ILooseState, "places" | "rigids">,
  other: Pick<ILooseState, "places" | "rigids">,
): number {
  function apart(
    now: Float64Array,
    then: Float64Array,
    at: number,
    count: number,
    sign: 1 | -1,
  ): number {
    let square: number = 0;
    for (let k: number = at; k < at + count; ++k)
      square += squared(now[k] - sign * then[k]);
    return Math.sqrt(square);
  }
  let most: number = 0;
  for (let at: number = 0; at < one.places.length; at += 3)
    most = Math.max(most, apart(one.places, other.places, at, 3, 1));
  for (const [number, { reach }] of bodies.entries()) {
    const at: number = STATE * number;
    // The four numbers of a small turn change by half of its angle. Both signs are one attitude.
    const turned: number = 2 *
      Math.min(apart(one.rigids, other.rigids, at + 3, 4, 1), apart(one.rigids, other.rigids, at + 3, 4, -1));
    most =
      Math.max(most, apart(one.rigids, other.rigids, at, 3, 1) + reach * turned);
  }
  return most;
}
