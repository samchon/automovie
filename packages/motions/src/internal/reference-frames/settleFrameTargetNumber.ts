import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanQuantity,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
} from "@automovie/interface";

import { settleHumanQuantity } from "../seeded-variation/settleHumanQuantity";

/** Settle a number that a place states outright, by a range or as a quantity. */
export function settleFrameTargetNumber(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  stated:
    | number
    | IAutoMovieMotionHumanVariation.IRange
    | IAutoMovieMotionHumanQuantity,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  if (typeof stated === "number") return { success: true, value: stated };
  const settled: ReturnType<typeof settleHumanQuantity> = settleHumanQuantity(
    context,
    axis,
    "type" in stated ? stated : { type: "range", range: stated },
  );
  return settled.success
    ? { ...settled, value: settled.value.value }
    : settled;
}
