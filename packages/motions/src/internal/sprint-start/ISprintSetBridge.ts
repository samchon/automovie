import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The bridged hand's contact and wrist placement. */
export interface ISprintSetBridge {
  /**
   * The index pad's and the thumb pad's targets on the track.
   */
  targets: IAutoMovieMotionHumanBodyFitTypes.ITarget[];

  /**
   * The seed's wrist, over the pads' middle by the pads' reach from the
   * wrist, world metres.
   */
  wrist: IAutoMovieVector3;
}
