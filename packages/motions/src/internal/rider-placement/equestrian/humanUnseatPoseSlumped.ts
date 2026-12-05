import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * The seated posture slumped over the neck by a ratio.
 * Parameter posture: The carried seat.
 * Parameter ratio: 0 upright to 1 slumped.
 * Returns: The posture.
 */
export function humanUnseatPoseSlumped(
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
): IAutoMovieMotionHumanPosture {
  if (ratio <= 0) return posture;
  const spine: readonly [number, number, number] = posture.joints.spine ?? [
    0, 0, 0,
  ];
  const chest: readonly [number, number, number] = posture.joints.chest ?? [
    0, 0, 0,
  ];
  const neck: readonly [number, number, number] = posture.joints.neck ?? [
    0, 0, 0,
  ];
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...posture.joints,
    spine: [spine[0] + HUMAN_UNSEAT_POSE_FLEX.spine * ratio, spine[1], spine[2]],
    chest: [chest[0] + HUMAN_UNSEAT_POSE_FLEX.chest * ratio, chest[1], chest[2]],
    neck: [neck[0] + HUMAN_UNSEAT_POSE_FLEX.neck * ratio, neck[1], neck[2]],
  };
  return { ...posture, joints };
}

/**
 * The slump's trunk and neck flexion, degrees (provisional).
 */
const HUMAN_UNSEAT_POSE_FLEX: Readonly<Record<FLEXEntryItem, number>> = {
  spine: 35,
  chest: 25,
  neck: 30,
};

/**
 * The alternatives of `FLEXEntryItem`'s site.
 */
type FLEXEntryItem = "spine" | "chest" | "neck";
