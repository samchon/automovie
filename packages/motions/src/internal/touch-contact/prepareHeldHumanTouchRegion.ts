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
