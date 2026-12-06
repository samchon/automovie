import type {
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

export interface IShareCourse {
  track: IAutoMovieMotionHumanPreparedProp;
  input?: IAutoMovieMotionHumanPreparedInput;
  at(t: number): IAutoMovieRigidTransform;
}
