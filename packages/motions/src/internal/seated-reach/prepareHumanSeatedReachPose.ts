import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSeatedReach,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { prepareHumanTrunkPosePivot } from "../../compose/internal/prepareHumanTrunkPosePivot";

/**
 * A posture leaned forward by a ratio of each joint's room: the whole body
 * pitched about the hips for the hip joints, which keeps the hips on the seat
 * (`humanTrunkPosePivot`), and each spine joint's flexion added.
 * Parameter body: The body.
 * Parameter joints: The joints and their rooms (`rooms`).
 * Returns: For the posture and ratio of each room, in [0, 1], the leaned posture; the
 * posture itself when no joint leans.
 */
export function prepareHumanSeatedReachPose(
  body: IAutoMovieMotionHumanBody,
  joints: readonly IAutoMovieMotionHumanSeatedReach.IJoint[],
): (posture: IAutoMovieMotionHumanPosture, ratio: number) => IAutoMovieMotionHumanPosture {
  const hips: IAutoMovieMotionHumanSeatedReach.IJoint | undefined =
    joints.find(
      (j: IAutoMovieMotionHumanSeatedReach.IJoint): boolean =>
        j.bone === "hips",
    );
  const spine: readonly IAutoMovieMotionHumanSeatedReach.IJoint[] =
    joints.filter(
      (j: IAutoMovieMotionHumanSeatedReach.IJoint): boolean =>
        j.bone !== "hips",
    );
  const pivot: ReturnType<typeof prepareHumanTrunkPosePivot> | undefined =
    hips === undefined ? undefined : prepareHumanTrunkPosePivot(body);
  return (posture, ratio): IAutoMovieMotionHumanPosture => {
    if (joints.length === 0 || ratio === 0) return posture;
    const pitched: IAutoMovieMotionHumanPosture =
      hips === undefined || pivot === undefined
        ? posture
        : pivot(posture, {
            pitch: ratio * hips.room,
            roll: 0,
          });
    const flexed: IAutoMovieMotionHumanPosture["joints"] = {
      ...pitched.joints,
    };
    for (const j of spine) {
      const held: readonly [number, number, number] = flexed[j.bone] ?? [
        0, 0, 0,
      ];
      flexed[j.bone] = [held[0] + ratio * j.room, held[1], held[2]];
    }
    return { ...pitched, joints: flexed };
  };
}
