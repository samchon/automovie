import type { ILooseRule } from "./ILooseRule";
import { dotAcross } from "./dotAcross";

/**
 * Tell whether the friction of a touch that slides counts in a step.
 *
 * It is fixed at the begin of the step by what the touch did before. The force jumps between both
 * numbers, and a jump within a step would leave its rounds without an answer.
 *
 * @param slid Whether the touch slid at the end of the step before, or `null` when there was none.
 *   Then it slides where both arrive with a slip.
 * @param slip Speed of the first side against the second at the begin, metres per second.
 * @param normal Unit normal of the touch.
 * @param least Square of the speed below which a slip is none.
 */
export function countsSliding(
  { friction, sliding }: Pick<ILooseRule, "friction" | "sliding">,
  slid: boolean | null,
  slip: ArrayLike<number>,
  normal: ArrayLike<number>,
  least: number,
): boolean {
  return sliding < friction && (slid ?? dotAcross(slip, slip, normal) > least);
}
