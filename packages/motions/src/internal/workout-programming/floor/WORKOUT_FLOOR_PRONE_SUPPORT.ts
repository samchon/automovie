import type { IAutoMovieMotionHumanWorkoutKind } from "@automovie/interface";

/**
 * The hands and the toes bear.
 */
export const WORKOUT_FLOOR_PRONE_SUPPORT: readonly IAutoMovieMotionHumanWorkoutKind.ISupport[] = [
  { part: "leftHand", kind: "plant" },
  { part: "rightHand", kind: "plant" },
  { part: "leftFoot", kind: "plant" },
  { part: "rightFoot", kind: "plant" },
];
