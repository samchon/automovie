import type { ILooseCase } from "./ILooseCase";
import type { ILooseSample } from "./ILooseSample";
import type { ILooseState } from "./ILooseState";
import { readSwings } from "./readSwings";

/**
 * Take from a state what is stored of it.
 *
 * @param side Whether what leads counts as it was before this second or as it goes on.
 */
export function sampleState(
  one: ILooseCase,
  { places, speeds, rigids, turns }: ILooseState,
  second: number,
  side: "left" | "right",
): ILooseSample {
  return {
    second,
    side,
    places,
    speeds,
    rigids,
    turns,
    swings: readSwings(one, rigids, turns, second, side),
  };
}
