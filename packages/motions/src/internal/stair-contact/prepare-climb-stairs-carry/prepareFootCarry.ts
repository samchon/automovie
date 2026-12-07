import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionHumanSupportCarry } from "@automovie/interface";

import type { FootCarry } from "./FootCarry";
import type { IBorne } from "./IBorne";
import { prepareFootSwing } from "./prepareFootSwing";

/**
 * A foot's carry: its plants', and between two of them from the one to the
 * other.
 */
export function prepareFootCarry(
  plants: readonly IBorne[],
  still: IAutoMovieMotionHumanSupportCarry.ICarry,
): FootCarry {
  if (plants.length === 0)
    return (): IAutoMovieMotionHumanSupportCarry.ICarry => still;
  const ends: number[] = [];
  for (const { end } of plants)
    ends.push(Math.max(ends.at(-1) ?? -Infinity, end));
  const find: (ratio: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      ends.length,
      (index: number): number => ends[index]!,
    );
  const final: IBorne = plants.at(-1)!;
  const carries: readonly FootCarry[] = plants.map(
    (plant: IBorne, index: number): FootCarry => {
      const before: IBorne | undefined = plants[index - 1];
      return before === undefined
        ? (ratio, _anchor, now) => plant.carry(ratio, now)
        : prepareFootSwing(before, plant);
    },
  );
  return (ratio, anchor, now) => {
    const index: number = find(ratio);
    return index === carries.length
      ? final.carry(ratio, now)
      : carries[index]!(ratio, anchor, now);
  };
}
