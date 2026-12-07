import type { IAutoMovieMotionHumanWorkoutKind } from "@automovie/interface";

/**
 * A kind done lying or sitting on the floor, the pelvis kept.
 */
export function createWorkoutBodyweightFloorKind(
  base: IAutoMovieMotionHumanWorkoutKind["base"],
  supports: readonly IAutoMovieMotionHumanWorkoutKind.ISupport[],
  reps: number,
  route: IAutoMovieMotionHumanWorkoutKind["route"],
  alternate: boolean = false,
): IAutoMovieMotionHumanWorkoutKind {
  return {
    base,
    anchor: "hips",
    pin: ["leftUpperLeg", "rightUpperLeg"],
    supports,
    alternate,
    enter: 2.4,
    count: reps,
    route,
  };
}
