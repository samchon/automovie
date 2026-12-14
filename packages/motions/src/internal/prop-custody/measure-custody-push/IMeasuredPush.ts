import type {
  IAutoMovieMotionHumanCustodyPushed,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Successful effort and the entry placement shared by the push planner. */
export interface IMeasuredPush {
  /** Mean handle height above the supporting floor, metres. */
  height: number;
  effort: IAutoMovieMotionHumanCustodyPushed;
  reader: IAutoMovieMotionHumanPropReader;
  entry: IAutoMovieRigidTransform;
}
