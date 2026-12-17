import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanQuantity,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanQuantitySettled } from "./IHumanQuantitySettled";
import { settleHumanQuantity } from "./settleHumanQuantity";

/** The number a field states outright, by a range or as a quantity, with what it was read from. */
export function settleHumanNumber(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  stated:
    | number
    | IAutoMovieMotionHumanVariation.IRange
    | IAutoMovieMotionHumanQuantity,
): IAutoMovieResult<IHumanQuantitySettled, IAutoMovieMotionError, null> {
  if (typeof stated === "number")
    return { success: true, value: { value: stated, uses: [] } };
  return settleHumanQuantity(
    context,
    axis,
    "type" in stated ? stated : { type: "range", range: stated },
  );
}
