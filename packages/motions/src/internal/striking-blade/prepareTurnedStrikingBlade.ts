import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { HUMAN_TRUNK_POSE_CHEST } from "../../compose/internal/HUMAN_TRUNK_POSE_CHEST";

/** Prepare the torso turn read by the staged blade. */
export function prepareTurnedStrikingBlade(
  turn: number,
): (
  posture: IAutoMovieMotionHumanPosture,
  ratio?: number,
) => IAutoMovieMotionHumanPosture {
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number = 1,
  ): IAutoMovieMotionHumanPosture => {
    const degrees: number = turn * ratio;
    if (degrees === 0) return posture;
    const chest: readonly [number, number, number] = posture.joints.chest ?? [
      0, 0, 0,
    ];
    const spine: readonly [number, number, number] = posture.joints.spine ?? [
      0, 0, 0,
    ];
    return {
      ...posture,
      joints: {
        ...posture.joints,
        chest: [
          chest[0],
          chest[1],
          chest[2] + HUMAN_TRUNK_POSE_CHEST * degrees,
        ],
        spine: [
          spine[0],
          spine[1],
          spine[2] + (1 - HUMAN_TRUNK_POSE_CHEST) * degrees,
        ],
      },
    };
  };
}
