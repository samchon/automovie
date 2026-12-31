import type { ILooseCase } from "./ILooseCase";
import type { ILooseSample } from "./ILooseSample";
import type { ILooseState } from "./ILooseState";
import { readSwings } from "./readSwings";

/**
 * Take from a state what is stored of it.
 *
 * @param side Whether what leads counts as it was before this second or as it goes on.
 * @param previous A retained mesh sample whose unchanged rows can be shared.
 */
export function sampleState(
  one: ILooseCase,
  { places, speeds, rigids, turns }: ILooseState,
  second: number,
  side: "left" | "right",
  previous?: ILooseSample,
): ILooseSample {
  return {
    second,
    side,
    places: share(places, previous?.places),
    speeds: share(speeds, previous?.speeds),
    rigids,
    turns,
    swings: readSwings(one, rigids, turns, second, side),
  };
}

/** Preserve signed zeros, cuts and both sides of velocity jumps. */
function share(current: Float64Array, previous?: Float64Array): Float64Array {
  if (!previous || previous === current || previous.length !== current.length) return current;
  for (let k: number = 0; k < current.length; ++k)
    if (!Object.is(previous[k], current[k])) return current;
  return previous;
}
