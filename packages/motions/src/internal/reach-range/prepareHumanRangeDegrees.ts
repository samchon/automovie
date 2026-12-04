import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanRange,
} from "@automovie/interface";

import { humanRangeAdmitAmount } from "./humanRangeAdmitAmount";
import { humanRangeShareOf } from "../../compose/internal/humanRangeShareOf";
import { prepareHumanRangeChecked } from "./prepareHumanRangeChecked";
import { prepareHumanRangeLimit } from "../../compose/internal/prepareHumanRangeLimit";

/*
 * The clinical degrees of a joint's motion by an amount.
 * Parameter bone: The joint.
 * Parameter motion: The motion.
 * Returns: The reader, from the amount, on any rung, of the signed degrees, as
 * the posture's clinical angles are.
 * When the joint has no range, the motion's axis is locked or
 * has no room, explicit degrees are negative or past the limit, or an
 * explicit source is empty.
 */
export function prepareHumanRangeDegrees(
  bone: AutoMovieHumanoidBone,
  motion: IAutoMovieMotionHumanRange.Motion,
): (input: IAutoMovieMotionHumanRange.Amount) => number {
  const end: number | null = prepareHumanRangeLimit(bone)(motion);
  if (end === null) throw new Error(`${bone} has no range in ${motion}`);
  const check: ReturnType<typeof prepareHumanRangeChecked> =
    prepareHumanRangeChecked(Math.abs(end), `${bone} ${motion}`);
  const sign: number = Math.sign(end);
  return (input: IAutoMovieMotionHumanRange.Amount): number => {
    const amount: IAutoMovieMotionHumanRange.IAmountSource = humanRangeAdmitAmount(
      input,
    );
    if (amount.type !== "explicit") return humanRangeShareOf(amount) * end;
    check(amount);
    return sign * amount.degrees;
  };
}
