import type { IAutoMovieMotionHumanRangeExplicit } from "@automovie/interface";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";


/**
 * Refuses explicit degrees that are unsourced, negative or past a limit.
 */
export function prepareHumanRangeChecked(
  most: number,
  what: string,
): (amount: IAutoMovieMotionHumanRangeExplicit) => void {
  return (amount: IAutoMovieMotionHumanRangeExplicit): void => {
    if (amount.source.trim() === "")
      throw new Error("Explicit degrees state their source");
    HumanMotionBound.within(
      what,
      amount.degrees,
      0,
      most,
      "degrees",
    );
  };
}
