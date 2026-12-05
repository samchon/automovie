import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHighFive,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanTouch,
} from "@automovie/interface";

import { prepareHumanTouch } from "../internal/touch-contact/prepareHumanTouch";
import { prepareHumanKiss } from "../internal/kiss/prepareHumanKiss";
import { prepareHumanHighFive } from "../internal/partner-contact/prepareHumanHighFive";

/**
 * Touch action templates between partners. Each prepares its motion once as
 * data; its descriptor is its row in `AutoMovieMotionHumanTouchTable`.
 */
export namespace AutoMovieMotionHumanTouch {
  /**
   * Touch a named region or affordance with one or both hands. The approach,
   * stroke, hold and return follow the declared touch kind and effector.
   * A still fingertip touch to the performer's shoulder keeps the fingers
   * relaxed and brings the elbow forward.
   *
   * @param context The occurrence with its touch parameters.
   * @param repetition The fixed seconds per repetition for a measured touch row.
   * @returns The prepared touch, with its contact and release events.
   * @throws {AutoMovieMotionHumanRefusal} When the touch parameters or reach
   *   cannot be admitted.
   * @mechanics delegated
   */
  export function touch(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
    repetition?: number,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanTouch(context, repetition);
  }

  /**
   * Bring the lips to a partner's region, or share a presented-hand kiss.
   * @param context The performer, partner, region, hold and optional role.
   * @returns The prepared approach, contact and parting.
   * @throws {AutoMovieMotionHumanRefusal} For an unreachable region or invalid hand role.
   * @mechanics delegated
   */
  export function kiss(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanKiss(context);
  }

  /**
   * Bring one hand, or the prop it holds, to one contact shared with a partner
   * at one shared second, then part.
   *
   * The contact, its facing, its second and its dwell are the meeting's
   * (`AutoMovieMotionHumanMeeting.share`), so both partners read one record
   * whichever prepares first; the earlier subject initiates. Each hand reaches
   * its contact frame exactly at the meeting's second, stays the dwell, and
   * goes back over its free-space travel time (`AutoMovieMotionHumanReach.arm`).
   * A striking hand's last stretch in and first stretch out run along the
   * contact's normal, half a hand's length each (MoveIt's pre-grasp approach
   * and post-grasp retreat; the length is provisional), so the two hands never
   * pass through each other.
   *
   * Cases, by parameter:
   *
   * - `kind: "high"` (default): a high five at the crowns' band, palms flat.
   * - `kind: "low"`: a low five at the waists'; the initiator holds its palm up
   *   and only the responder strikes.
   * - `kind: "fist"`: a fist bump at the chests', hands closed.
   * - `prop`: a toast, the prop's `point` (a glass's `lip` when absent)
   *   meeting glass to glass at the chests', the grip kept.
   * - `window`: the contact falls at its `from` and parts at its `to`.
   * - `at`: the hand goes to that world point, as pairs meet at one point in a
   *   toast of four, keeping the pair's second and facing.
   *
   * Events: `meet` at the contact, shared by both partners, and `rebound` as
   * the hands part.
   *
   * @param context The occurrence, with the partner, variant, hand, prop,
   *   window and point bound.
   * @returns The prepared meeting.
   * @throws {AutoMovieMotionHumanRefusal} As the meeting refuses the roles or
   *   their reach.
   * @mechanics delegated
   */
  export function highFive(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHighFive.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanHighFive(context);
  }
}
