import type {
  IAutoMovieMotionHumanPreparedLevel,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** An offered prop's frame and the level it is held at. */
export interface ICustodyOffer {
  frame: IAutoMovieRigidTransform;
  level: IAutoMovieMotionHumanPreparedLevel;
}
