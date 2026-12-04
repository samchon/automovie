import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_TRUNK_POSE_ZERO } from "../../compose/internal/HUMAN_TRUNK_POSE_ZERO";
import type { IHumanTrunkPoseSpinal } from "./IHumanTrunkPoseSpinal";
import { prepareHumanTrunkPoseRoom } from "./prepareHumanTrunkPoseRoom";

/*
 * The most a lean may bend the spinal joints on one axis from a posture:
 * the summed room of the weighted joints, degrees.
 * Parameter body: The body.
 * Parameter axis: 0 for flexion, 1 for the side bend.
 * Parameter weights: The lumbar, thoracic and cervical weights.
 * Returns: The reader of the degrees from a posture and the side: +1 forward
 * or to the left, -1 back or to the right.
 */
export function prepareHumanTrunkPoseBendRoom(
  body: IAutoMovieMotionHumanBody,
  axis: 0 | 1,
  weights: Readonly<IHumanTrunkPoseSpinal>,
): (posture: IAutoMovieMotionHumanPosture, sign: number) => number {
  const spine: ((present: number, sign: number) => number) | undefined =
    weights.lumbar > 0
      ? prepareHumanTrunkPoseRoom(body, "spine", axis)
      : undefined;
  const chest: ((present: number, sign: number) => number) | undefined =
    weights.thoracic > 0
      ? prepareHumanTrunkPoseRoom(body, "chest", axis)
      : undefined;
  const neck: ((present: number, sign: number) => number) | undefined =
    weights.cervical > 0
      ? prepareHumanTrunkPoseRoom(body, "neck", axis)
      : undefined;
  // The side bend to the left is a negative abduction.
  const side: number = axis === 1 ? -1 : 1;
  return (
    { joints }: IAutoMovieMotionHumanPosture,
    sign: number,
  ): number => {
    const toward: number = side * sign;
    let sum: number = 0;
    if (spine !== undefined)
      sum += spine((joints.spine ?? HUMAN_TRUNK_POSE_ZERO)[axis], toward);
    if (chest !== undefined)
      sum += chest((joints.chest ?? HUMAN_TRUNK_POSE_ZERO)[axis], toward);
    if (neck !== undefined)
      sum += neck((joints.neck ?? HUMAN_TRUNK_POSE_ZERO)[axis], toward);
    return sum;
  };
}
