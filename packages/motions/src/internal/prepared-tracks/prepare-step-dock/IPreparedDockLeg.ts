import type {
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The prepared stance, swing and ankle reader used to lower the root keys. */
export interface IPreparedDockLeg {
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[];
  contacts: readonly IAutoMovieMotionHumanPreparedContact[];
  ankle(
    time: number,
    platform: IAutoMovieRigidTransform,
    deck: IAutoMovieRigidTransform,
  ): IAutoMovieVector3;
}
