import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

/**
 * Describe an exercise anchored to its entry stance.
 *
 * The entry duration is in seconds. Alternation mirrors every other
 * repetition. Moving the bearing feet requires a stride.
 */
export function standingKind(
  pin: readonly AutoMovieHumanoidBone[],
  supports: readonly IAutoMovieMotionHumanWorkoutKind.ISupport[],
  enter: number,
  reps: number,
  route: IAutoMovieMotionHumanWorkoutKind["route"],
  alternate: boolean = false,
  strides: boolean = false,
): IAutoMovieMotionHumanWorkoutKind {
  return {
    base: "standing",
    anchor: "stance",
    pin,
    supports,
    enter,
    count: reps,
    route,
    alternate,
    strides,
  };
}
