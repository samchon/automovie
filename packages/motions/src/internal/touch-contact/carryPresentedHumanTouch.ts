import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMoviePose,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieHumanLimbGoal,
} from "@automovie/interface";
import { humanArmCarryCarried } from "../../compose/internal/humanArmCarryCarried";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import type { IHumanTouchPresentation } from "./IHumanTouchPresentation";

/**
 * The other arm brought up so a hand can touch a region on it: the touch law's
 * presentation of a forearm, a wrist or a hand to be scratched, patted or
 * looked at.
 */
/**
 * Carry the presented arm through the touch's entry, hold and return.
 * Parameter body: The touching body.
 * Parameter entry: Its actual entry pose.
 * Parameter shown: The presented arm already planned on that entry.
 * Parameter clock: The touch's phrase clock.
 * Returns: The arm primitive with the original explicit carry span.
 */
export function carryPresentedHumanTouch(
  body: IAutoMovieMotionHumanActionContext["body"],
  entry: IAutoMoviePose,
  shown: IHumanTouchPresentation,
  clock: IAutoMovieMotionClock,
): IAutoMovieMotionHumanPrimitive {
  return humanArmCarryCarried({
    body,
    side: shown.side,
    start: 0,
    end: clock.end,
    rest: prepareHumanArmAnglesAngles(shown.side)(entry),
    goal: (): IAutoMovieHumanLimbGoal => shown.goal,
    weight: clock.envelope(["start", "ready"], ["relax", "end"]),
    span: {
      start: clock.time("start"),
      ready: clock.time("ready"),
      relax: clock.time("relax"),
      end: clock.time("end"),
    },
  });
}
