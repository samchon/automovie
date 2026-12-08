import type {
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** A carrier course expressed in one frame throughout its prepared track. */
export interface IPushCourse {
  input?: IAutoMovieMotionHumanPreparedInput;
  track: IAutoMovieMotionHumanPreparedProp;
  times: readonly number[];
  at: (t: number) => IAutoMovieRigidTransform;
}
