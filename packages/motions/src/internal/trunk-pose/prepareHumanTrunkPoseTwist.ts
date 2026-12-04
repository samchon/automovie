import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_TRUNK_POSE_ZERO } from "../../compose/internal/HUMAN_TRUNK_POSE_ZERO";
import type { IHumanTrunkPoseSpinal } from "./IHumanTrunkPoseSpinal";
import { prepareHumanTrunkPoseDistribute } from "./prepareHumanTrunkPoseDistribute";
import { prepareHumanTrunkPoseRoom } from "./prepareHumanTrunkPoseRoom";

/*
 * A twist about the vertical shared over the lumbar (`spine`) and thoracic
 * (`chest`) joints by the given weights within each joint's room, and with
 * `righting` taken back by the neck and the head within theirs, half each,
 * so the head keeps facing as it did.
 * Parameter body: The body, for the joints' ranges.
 * Parameter weights: The lumbar and thoracic weights; the cervical weight is
 * not read.
 * Parameter righting: Whether the neck and the head take the twist back.
 * Returns: The reader of a posture with the spinal joints twisted by a yaw,
 * degrees, positive toward the performer's left.
 */
export function prepareHumanTrunkPoseTwist(
  body: IAutoMovieMotionHumanBody,
  weights: Readonly<IHumanTrunkPoseSpinal>,
  righting: boolean,
): (
  posture: IAutoMovieMotionHumanPosture,
  yaw: number,
) => IAutoMovieMotionHumanPosture {
  const distribute: (angle: number, rooms: readonly number[]) => number[] =
    prepareHumanTrunkPoseDistribute([weights.lumbar, weights.thoracic]);
  const spineRoom: (present: number, sign: number) => number =
    prepareHumanTrunkPoseRoom(body, "spine", 2);
  const chestRoom: (present: number, sign: number) => number =
    prepareHumanTrunkPoseRoom(body, "chest", 2);
  const twisted: (
    posture: IAutoMovieMotionHumanPosture,
    yaw: number,
  ) => ITwisted = (posture, yaw) => {
    const spine: readonly [number, number, number] =
      posture.joints.spine ?? HUMAN_TRUNK_POSE_ZERO;
    const chest: readonly [number, number, number] =
      posture.joints.chest ?? HUMAN_TRUNK_POSE_ZERO;
    const sign: number = Math.sign(yaw);
    const shares: number[] = distribute(yaw, [
      spineRoom(spine[2], sign),
      chestRoom(chest[2], sign),
    ]);
    return {
      joints: {
        ...posture.joints,
        spine: [spine[0], spine[1], spine[2] + shares[0]!],
        chest: [chest[0], chest[1], chest[2] + shares[1]!],
      },
      turned: shares[0]! + shares[1]!,
    };
  };
  if (!righting)
    return (
      posture: IAutoMovieMotionHumanPosture,
      yaw: number,
    ): IAutoMovieMotionHumanPosture => ({
      ...posture,
      joints: twisted(posture, yaw).joints,
    });
  function prepareRighted(
    bone: "neck" | "head",
  ): (
    was: readonly [number, number, number] | undefined,
    back: number,
  ) => readonly [number, number, number] {
    const room: (present: number, sign: number) => number =
      prepareHumanTrunkPoseRoom(body, bone, 2);
    return (
      was: readonly [number, number, number] | undefined,
      back: number,
    ): readonly [number, number, number] => {
      const [pitch, roll, yaw] = was ?? HUMAN_TRUNK_POSE_ZERO;
      const direction: number = Math.sign(back);
      return [
        pitch,
        roll,
        yaw + direction * Math.min(Math.abs(back), room(yaw, direction)),
      ];
    };
  }
  const neck: ReturnType<typeof prepareRighted> = prepareRighted("neck");
  const head: ReturnType<typeof prepareRighted> = prepareRighted("head");
  return (
    posture: IAutoMovieMotionHumanPosture,
    yaw: number,
  ): IAutoMovieMotionHumanPosture => {
    const { joints, turned }: ITwisted = twisted(posture, yaw);
    const back: number = -turned / 2;
    return {
      ...posture,
      joints: {
        ...joints,
        neck: neck(joints.neck, back),
        head: head(joints.head, back),
      },
    };
  };
}

/*
 * The joints with the spine and the chest twisted, and the twist they took,
 * degrees.
 */
interface ITwisted {
  joints: IAutoMovieMotionHumanPosture["joints"];
  turned: number;
}
