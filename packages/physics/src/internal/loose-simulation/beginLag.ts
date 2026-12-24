import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseLag } from "./ILooseLag";
import type { ILooseState } from "./ILooseState";
import { courseOfLag } from "./courseOfLag";
import { createState } from "./createState";
import { keepWays } from "./keepWays";
import { layBases } from "./layBases";
import { layStart } from "./layStart";
import { readBase } from "./readBase";
import { unpackMemory } from "./unpackMemory";

/**
 * Lay the state at the begin.
 *
 * What nobody gives a state hangs as if it had come to rest beside what carries it, and goes with that.
 *
 * @param length Seconds of the first frame, over which its first speed is read.
 * @returns The state, and whether it goes on from a request whose touches count.
 */
export function beginLag(
  one: ILooseCase,
  lag: ILooseLag,
  start: "settled" | readonly AutoMoviePhysicsLooseSimulation.IState[],
  length: number,
): { readonly state: ILooseState; readonly goesOn: boolean } {
  if (start !== "settled") {
    const { state, begins } = unpackMemory(one, start);
    return { state, goesOn: !begins };
  }
  const { start: second } = one.props.interval;
  const bases: Float64Array = layBases(one, second);
  const base = (at: number): Float64Array => readBase(one, bases, at);
  const state: ILooseState = createState(one, layStart(one, second), second, bases);
  const { from: places, speeds } = courseOfLag(one, lag, base, second, second + length);
  keepWays(lag, places, base(second));
  return {
    state: { ...state, places, speeds, before: places, past: speeds, rest: places },
    goesOn: false,
  };
}
