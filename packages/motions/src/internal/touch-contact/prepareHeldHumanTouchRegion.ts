import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTouchSite,
} from "@automovie/interface";
import { prepareHumanTouchHolding } from "./prepareHumanTouchHolding";

/**
 * A region read as perceived outside the hold and as felt inside it.
 * Parameter clock: The touch's clock.
 * Parameter perceived: The region as the touch reads it on the way.
 * Parameter held: The region as the touch reads it while the hand is on it.
 * Returns: The region at a posture and a time since the action's start.
 *
 * How a touch reads the person it touches: as perceived on the way to them, and
 * as they are while the hand is on them.
 *
 * Before the hand arrives (`ready`) and after it leaves (`relax`), the partner
 * is a tracked person, read where the performer saw them a reaction time
 * earlier (`HumanPerception.REACTION`). Between, the hand lies on the partner's
 * body and rides it, as the hand of a clinch, a carry or a handshake does, so
 * the partner's region and colliders are read where the partner was a held
 * limb's feedback delay before (`HumanPerception.HELD`): the hand follows the
 * partner by touch, not by sight, and two people each with a hand on the other
 * would otherwise each read the posture the other is still solving. Read as
 * perceived, the palm of a shove trailed the chest it pushed by up to 0.2 m as
 * the receiver staggered away; felt, it trails by the chest's travel over the
 * feedback delay. The hold is half open, from `ready` up to, not including,
 * `relax` (`prepareHolding`), so a read at `ready` is felt and one at `relax`
 * is perceived. The plan's own reads of the arrival (`preparePerceived`, the
 * instant a touch plans its clearing trajectory against) are still perceived at
 * its start, so a trajectory planned on the way never reads the partner at a
 * contact still to come.
 */
export function prepareHeldHumanTouchRegion(
  clock: IAutoMovieMotionClock,
  perceived: IAutoMovieMotionHumanTouch.ITouch["region"],
  held: IAutoMovieMotionHumanTouch.ITouch["region"],
): IAutoMovieMotionHumanTouch.ITouch["region"] {
  const holding: (t: number) => boolean = prepareHumanTouchHolding(clock);
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    projection?: Parameters<IAutoMovieMotionHumanTouch.ITouch["region"]>[2],
  ): IAutoMovieMotionHumanTouchSite.IFrame =>
    holding(t)
      ? held(posture, t, projection)
      : perceived(posture, t, projection);
}
