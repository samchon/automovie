import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanTrunkPoseBend } from "../trunk-pose/prepareHumanTrunkPoseBend";
import { prepareHumanTrunkPosePelvisRoom } from "../trunk-pose/prepareHumanTrunkPosePelvisRoom";
import { prepareHumanTrunkPosePivot } from "../trunk-pose/prepareHumanTrunkPosePivot";
import { prepareHumanTrunkPosePelvisPitch } from "../trunk-posture/prepareHumanTrunkPosePelvisPitch";
import type { IAuthoredHumanTrunkLean } from "./IAuthoredHumanTrunkLean";

/**
 * A forward and a side lean shared as the share says. A side lean positive
 * toward the performer's left rolls the pelvis to the left, a negative roll.
 * Under the rhythm the pelvis takes its share of a forward lean up to its
 * room and the spine takes the rest in the spine's shares, each joint within
 * its range; any other direction is the pelvis's alone.
 */
export function prepareHumanTrunkSharedLean(
  body: IAutoMovieMotionHumanActionContext["body"],
  props: IAuthoredHumanTrunkLean,
): (
  posture: IAutoMovieMotionHumanPosture,
  forward: number,
  side: number,
) => IAutoMovieMotionHumanPosture {
  const { weights } = props;
  const pivot: ReturnType<typeof prepareHumanTrunkPosePivot> =
    prepareHumanTrunkPosePivot(body);
  const bend: ReturnType<typeof prepareHumanTrunkPoseBend> =
    prepareHumanTrunkPoseBend(body, weights);
  if (props.share === "hips")
    return (
      posture: IAutoMovieMotionHumanPosture,
      forward: number,
      side: number,
    ): IAutoMovieMotionHumanPosture =>
      pivot(posture, { pitch: forward, roll: -side });
  if (props.share === "spine")
    return (
      posture: IAutoMovieMotionHumanPosture,
      forward: number,
      side: number,
    ): IAutoMovieMotionHumanPosture => bend(posture, forward, side);
  const pelvisPitch: ReturnType<typeof prepareHumanTrunkPosePelvisPitch> =
    prepareHumanTrunkPosePelvisPitch();
  const pelvisRoom: ReturnType<typeof prepareHumanTrunkPosePelvisRoom> =
    prepareHumanTrunkPosePelvisRoom(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    forward: number,
    side: number,
  ): IAutoMovieMotionHumanPosture => {
    const pelvis: number = pelvisPitch(forward, pelvisRoom(posture));
    return pivot(bend(posture, forward - pelvis, 0), {
      pitch: pelvis,
      roll: -side,
    });
  };
}
