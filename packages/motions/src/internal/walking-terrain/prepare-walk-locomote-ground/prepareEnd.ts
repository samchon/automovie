import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IWalkFootEnd } from "../../walk-foot-contacts/IWalkFootEnd";
import type { IStanceEnd } from "./IStanceEnd";

/**
 * A foot's settled stances by the seconds they were settled at.
 */
export function prepareEnd(
  ends: readonly IStanceEnd[],
  side: AutoMovieHumanSide,
): (t: number) => IWalkFootEnd {
  const own: readonly IStanceEnd[] = ends
    .filter((end: IStanceEnd): boolean => end.side === side)
    .sort((a: IStanceEnd, b: IStanceEnd): number => a.time - b.time);
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      own.length,
      (index: number): number => own[index]!.time,
    );
  return (t: number): IWalkFootEnd => {
    const end: IStanceEnd | undefined = own[after(t) - 1];
    if (end === undefined || end.time !== t)
      throw new Error(
        `walkLocomoteGround: no ${side} stance end is prepared at ${t} s.`,
      );
    return end.foot;
  };
}
