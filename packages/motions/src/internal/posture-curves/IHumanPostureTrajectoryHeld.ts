import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * What a posture trajectory's knot holds until the next knot: the limbs only
 * some knots set, the traced limbs' other fields and the posture's own
 * rotation and digits.
 */
export interface IHumanPostureTrajectoryHeld {
  /** The limbs only some knots set, as this knot sets them. */
  limbs: IAutoMovieMotionHumanPosture["limbs"];

  /** The traced limbs' goals, in traced order. */
  goals: IAutoMovieHumanLimbGoal[];

  /** The posture's rotation and digits, where the knot sets them. */
  rest: Pick<IAutoMovieMotionHumanPosture, "rotation" | "digits">;
}
