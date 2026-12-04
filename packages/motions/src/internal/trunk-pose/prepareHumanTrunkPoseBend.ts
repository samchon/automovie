import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_TRUNK_POSE_ZERO } from "../../compose/internal/HUMAN_TRUNK_POSE_ZERO";
import type { IHumanTrunkPoseSpinal } from "./IHumanTrunkPoseSpinal";
import { prepareHumanTrunkPoseDistribute } from "./prepareHumanTrunkPoseDistribute";
import { prepareHumanTrunkPoseRoom } from "./prepareHumanTrunkPoseRoom";

/*
 * A lean shared over the spinal joints: a forward flexion and a side bend,
 * each shared over the lumbar (`spine`), thoracic (`chest`) and cervical
 * (`neck`) joints by the given weights within each joint's room, the pelvis
 * and every other joint unchanged.
 * Parameter body: The body, for the joints' ranges.
 * Parameter weights: The lumbar, thoracic and cervical weights.
 * Returns: The reader of a posture with the spinal joints bent by a forward
 * flexion, degrees, negative extending, and a side bend, degrees, positive
 * toward the performer's left.
 */
export function prepareHumanTrunkPoseBend(
  body: IAutoMovieMotionHumanBody,
  weights: Readonly<IHumanTrunkPoseSpinal>,
): (
  posture: IAutoMovieMotionHumanPosture,
  flexion: number,
  side: number,
) => IAutoMovieMotionHumanPosture {
  const distribute: (angle: number, rooms: readonly number[]) => number[] =
    prepareHumanTrunkPoseDistribute([
      weights.lumbar,
      weights.thoracic,
      weights.cervical,
    ]);
  function prepareAxis(
    axis: 0 | 1,
  ): (
    joints: IAutoMovieMotionHumanPosture["joints"],
    angle: number,
  ) => IAutoMovieMotionHumanPosture["joints"] {
    const spineRoom: (present: number, sign: number) => number =
      prepareHumanTrunkPoseRoom(body, "spine", axis);
    const chestRoom: (present: number, sign: number) => number =
      prepareHumanTrunkPoseRoom(body, "chest", axis);
    const neckRoom: (present: number, sign: number) => number =
      prepareHumanTrunkPoseRoom(body, "neck", axis);
    const added: (
      was: readonly [number, number, number],
      share: number,
    ) => readonly [number, number, number] =
      axis === 0
        ? (was, share) => [was[0] + share, was[1], was[2]]
        : (was, share) => [was[0], was[1] + share, was[2]];
    return (
      joints: IAutoMovieMotionHumanPosture["joints"],
      angle: number,
    ): IAutoMovieMotionHumanPosture["joints"] => {
      if (angle === 0) return joints;
      const sign: number = Math.sign(angle);
      const spine: readonly [number, number, number] =
        joints.spine ?? HUMAN_TRUNK_POSE_ZERO;
      const chest: readonly [number, number, number] =
        joints.chest ?? HUMAN_TRUNK_POSE_ZERO;
      const neck: readonly [number, number, number] =
        joints.neck ?? HUMAN_TRUNK_POSE_ZERO;
      const shares: number[] = distribute(angle, [
        spineRoom(spine[axis], sign),
        chestRoom(chest[axis], sign),
        neckRoom(neck[axis], sign),
      ]);
      return {
        ...joints,
        spine: added(spine, shares[0]!),
        chest: added(chest, shares[1]!),
        neck: added(neck, shares[2]!),
      };
    };
  }
  const flexed: ReturnType<typeof prepareAxis> = prepareAxis(0);
  const abducted: ReturnType<typeof prepareAxis> = prepareAxis(1);
  return (
    posture: IAutoMovieMotionHumanPosture,
    flexion: number,
    side: number,
  ): IAutoMovieMotionHumanPosture => ({
    ...posture,
    // The side bend is about each joint's +Z, negative to the performer's
    // left (`AutoMovieEngineHumanoidJointAxes`), so a bend to the left is a
    // negative abduction.
    joints: abducted(flexed({ ...posture.joints }, flexion), -side),
  });
}
