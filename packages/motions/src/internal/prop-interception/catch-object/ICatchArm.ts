import type { IAutoMovieHumanLimbGoal, IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * An arm's goal among a posture's limbs.
 */
export interface ICatchArm {
  read: (
    limbs: IAutoMovieMotionHumanPosture["limbs"] | undefined,
  ) => IAutoMovieHumanLimbGoal | undefined;
  write: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    goal: IAutoMovieHumanLimbGoal,
  ) => IAutoMovieMotionHumanPosture["limbs"];
}
