import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_TRUNK_POSE_ZERO } from "../../compose/internal/HUMAN_TRUNK_POSE_ZERO";
import type { IHumanTrunkPoseSpinal } from "./IHumanTrunkPoseSpinal";
import { prepareHumanTrunkPoseRoom } from "./prepareHumanTrunkPoseRoom";

/*
 * The most a twist may turn the lumbar and thoracic joints from a posture
 * toward one side: their summed room, degrees.
 * Parameter body: The body.
 * Parameter weights: The lumbar and thoracic weights.
 * Returns: The reader of the degrees from a posture and the side: +1 toward
 * the performer's left, -1 toward the right.
 */
export function prepareHumanTrunkPoseTwistRoom(
  body: IAutoMovieMotionHumanBody,
  weights: Readonly<IHumanTrunkPoseSpinal>,
): (posture: IAutoMovieMotionHumanPosture, sign: number) => number {
  const spine: ((present: number, sign: number) => number) | undefined =
    weights.lumbar > 0
      ? prepareHumanTrunkPoseRoom(body, "spine", 2)
      : undefined;
  const chest: ((present: number, sign: number) => number) | undefined =
    weights.thoracic > 0
      ? prepareHumanTrunkPoseRoom(body, "chest", 2)
      : undefined;
  return (
    { joints }: IAutoMovieMotionHumanPosture,
    sign: number,
  ): number => {
    let sum: number = 0;
    if (spine !== undefined)
      sum += spine((joints.spine ?? HUMAN_TRUNK_POSE_ZERO)[2], sign);
    if (chest !== undefined)
      sum += chest((joints.chest ?? HUMAN_TRUNK_POSE_ZERO)[2], sign);
    return sum;
  };
}
