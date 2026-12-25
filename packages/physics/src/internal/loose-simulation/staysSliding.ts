import type { ILooseRule } from "./ILooseRule";
import { dotAcross } from "./dotAcross";

/**
 * Tell whether a touch slides at the end of a step.
 *
 * One that held slides once its friction has reached its limit and it actually moves across the
 * surface above the slip threshold. One that slid holds again once its friction stays below the
 * limit, or once its slip has turned round, because it stood still in between.
 *
 * @param slides Whether it slid at the begin.
 * @param slips Whether the friction has reached its limit.
 * @param before Speed of the first side against the second at the begin, metres per second.
 * @param after The same at the end.
 * @param normal Unit normal of the touch.
 * @param least Squared tangential speed below which a static touch does not switch to kinetic friction.
 */
export function staysSliding(
  { friction, sliding }: Pick<ILooseRule, "friction" | "sliding">,
  slides: boolean,
  slips: boolean,
  before: ArrayLike<number>,
  after: ArrayLike<number>,
  normal: ArrayLike<number>,
  least: number = 0,
): boolean {
  return sliding < friction &&
    slips &&
    (slides
      ? dotAcross(before, after, normal) >= 0
      : dotAcross(after, after, normal) > least);
}
