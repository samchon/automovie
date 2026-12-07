import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A leg's field of a posture's limbs: the reader of its goal and the writer of
 * a goal into a copy of the limbs.
 */
export interface ILeg {
  read: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
  ) => IAutoMovieHumanLimbGoal | undefined;
  write: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    goal: IAutoMovieHumanLimbGoal,
  ) => void;
}
