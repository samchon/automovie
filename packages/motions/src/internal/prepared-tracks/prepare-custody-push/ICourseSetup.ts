import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** The fixed inputs to preparing the course. */
export interface ICourseSetup {
  start: number;
  end: number;
  entry: IAutoMovieRigidTransform;
  beneath: (t: number) => IAutoMovieMotionHumanPosture;
}
