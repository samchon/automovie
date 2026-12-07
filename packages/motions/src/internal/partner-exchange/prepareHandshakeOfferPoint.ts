import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import type { IHandshakeOfferMeeting } from "./IHandshakeOfferMeeting";
import type { IHandshakeOfferSide } from "./IHandshakeOfferSide";
import type { IHandshakeReachAttempt } from "./IHandshakeReachAttempt";
import { prepareHandshakeOfferAttempt } from "./prepareHandshakeOfferAttempt";
import { readHandshakeReachRefusal } from "./readHandshakeReachRefusal";

/**
 * Where two shaking hands meet: the point both forearms reach from the elbows
 * of the two offering arms.
 *
 * Each upper arm is held `SHOULDER` forward of hanging, toward the partner in
 * the vertical plane through the two acting shoulders, and the point is the
 * lower of the two that lie one forearm (to the palm) from each elbow
 * (`resolveMutualGoal` on the elbows). Partners of one size meet
 * with both arms in the offering shape; a difference in elbow height turns
 * the two forearms and leaves the upper arms where they were, until the
 * pump's lowest point would lie beyond reach of the partner with the
 * higher elbow, whose upper arm then lowers toward hanging by the least angle
 * that keeps the point within (by bisection, as `shape` does in the plane).
 * The hands point along the line that halves the angle between the two
 * forearms, so each wrist deviates as much as the other.
 *
 * Elbows farther apart than the two forearms bring both upper arms forward by
 * one common angle, the least at which the forearms meet in line (by
 * bisection, the elbows' distance falling as the arms swing toward each
 * other). Elbows so near that the forearms meet steeper than the offering
 * slope would straighten an arm past EXTENDED at the bottom of the
 * pump: both upper arms then come back together, toward hanging and no
 * farther, by the least common angle (at most RETRACT) at which both
 * pump bottoms lie within reach, so the elbows bend more instead. Partners
 * whose chests would touch, or so near that the elbows pass each other or the
 * hands meet beyond a shoulder, have no meeting.
 *
 * Partners the rules cannot bring together are refused on `partner` with the
 * bound that failed and its measured value (the elbows' distance against the
 * two forearms, or the pump's lowest point against the reach of the partner
 * who overreaches it most), and with the band of shoulder gaps at which this
 * pair does shake hands as the feasible range.
 *
 * @param a One partner's body.
 * @param b The other's.
 * @param side The shaking hand of both.
 * @param pump How far the hands travel below the point after meeting, metres.
 * @returns From the two partners' acting shoulder joints, the meeting; the
 * point is the same for either order.
 * @throws {AutoMovieMotionHumanRefusal} When the partners stand too near or too far for
 * their arms to meet, naming the bound that failed and the gaps that would
 * plan.
 */
export function prepareHandshakeOfferPoint(
  a: IAutoMovieMotionHumanBody,
  b: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  pump: number,
): (first: IHandshakeOfferSide, second: IHandshakeOfferSide) => IHandshakeOfferMeeting {
  const attempt: ReturnType<typeof prepareHandshakeOfferAttempt> =
    prepareHandshakeOfferAttempt(a, b, side, pump);
  return (first: IHandshakeOfferSide, second: IHandshakeOfferSide): IHandshakeOfferMeeting => {
    const tried: IHandshakeReachAttempt = attempt(first, second);
    if (tried.success) return tried.meeting;
    throw readHandshakeReachRefusal(first, second, tried.miss, attempt);
  };
}
