import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * A frame at a second on the posture so far there.
 */
export type BeneathFrame = (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieRigidTransform;
