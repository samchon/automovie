import type { IAutoMovieMotionHumanRange } from "@automovie/interface";

import { HUMAN_REACH_LEAN_LIMIT } from "./HUMAN_REACH_LEAN_LIMIT";
import { humanRangeAdmitAmount } from "./humanRangeAdmitAmount";
import { humanRangeShareOf } from "../../compose/internal/humanRangeShareOf";
import { prepareHumanRangeChecked } from "./prepareHumanRangeChecked";

/*
 * The trunk's lean by an amount: a share of the reach's lean limit.
 * Returns: The reader, from the amount on any rung, of degrees, not negative.
 * When explicit degrees are negative or past the limit, or an
 * explicit source is empty.
 */
export function prepareHumanRangeLean(): (
  input: IAutoMovieMotionHumanRange.Amount,
) => number {
  const end: number = HUMAN_REACH_LEAN_LIMIT;
  const check: ReturnType<typeof prepareHumanRangeChecked> =
    prepareHumanRangeChecked(end, "the trunk's lean");
  return (input: IAutoMovieMotionHumanRange.Amount): number => {
    const amount: IAutoMovieMotionHumanRange.IAmountSource =
      humanRangeAdmitAmount(input);
    if (amount.type !== "explicit") return humanRangeShareOf(amount) * end;
    check(amount);
    return amount.degrees;
  };
}
