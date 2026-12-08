import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The hand's fixed palm frame and its placement on a live grip. */
export interface IPreparedRideReinPalm {
  readonly frame: IAutoMovieMotionHumanHand.IFrame;
  wrist(
    grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
    fingers: IAutoMovieVector3,
    cross?: number,
  ): IAutoMovieMotionHumanHand.IWrist;
}
