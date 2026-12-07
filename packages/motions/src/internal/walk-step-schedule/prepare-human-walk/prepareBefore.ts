import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { IHumanWalkFootKey } from "../../walk-foot-contacts/IHumanWalkFootKey";

/**
 * A foot's first key at a second, or the last key before it where none is
 * there, the first before every key; the keys' seconds ascend.
 */
export function prepareBefore(
  keys: readonly IHumanWalkFootKey[],
): (t: number) => IHumanWalkFootKey {
  const from: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      keys.length,
      (index: number): number => keys[index]!.time,
    );
  return (t: number): IHumanWalkFootKey => {
    const at: number = from(t);
    return keys[at]?.time === t ? keys[at]! : keys[Math.max(0, at - 1)]!;
  };
}
