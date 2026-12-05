import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTouchSite,
} from "@automovie/interface";
import { prepareHeldHumanTouchOthers } from "./prepareHeldHumanTouchOthers";
import type { IHumanTouchPartnerPartition } from "./IHumanTouchPartnerPartition";

/**
 * The region and the colliders of a touch of a person as its plan perceives
 * them: where the performer saw the person when the touch starts, a reaction
 * time behind its `start`, whatever second the plan reads them at, so no plan
 * reads the person ahead of the second it is made at
 * (`IAutoMovieMotionHumanArmCarry.ICarry.perceived`).
 * Parameter clock: The touch's clock.
 * Parameter perceived: The region as the touch reads it on the way.
 * Parameter colliders: The same reader used during the touch.
 * Returns: The region and the colliders at the touch's start, at any posture
 * and second.
 */
export function prepareHumanTouchPerceived(
  clock: IAutoMovieMotionClock,
  perceived: IAutoMovieMotionHumanTouch.ITouch["region"],
  colliders: ReturnType<typeof prepareHeldHumanTouchOthers>,
): IPerceivedResult {
  const start: number = clock.time("start");
  return {
    region: (
      posture: IAutoMovieMotionHumanPosture,
      _t: number,
      projection?: Parameters<IAutoMovieMotionHumanTouch.ITouch["region"]>[2],
    ): IAutoMovieMotionHumanTouchSite.IFrame =>
      perceived(posture, start, projection),
    others: (posture: IAutoMovieMotionHumanPosture): IHumanTouchPartnerPartition =>
      colliders(posture, start),
  };
}

/**
 * The record of `IPerceivedResult`'s site.
 */
type IPerceivedResult = {
  region: IAutoMovieMotionHumanTouch.ITouch["region"];
  others: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IHumanTouchPartnerPartition;
};
