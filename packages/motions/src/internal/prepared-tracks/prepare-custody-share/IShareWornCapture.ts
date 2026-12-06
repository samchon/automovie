import type {
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Displayed wear registration already admitted by the removal command. */
export interface IShareWornCapture {
  model: IAutoMovieMotionHumanPropReader;
  capture: number;
  seated: IAutoMovieRigidTransform;
}
