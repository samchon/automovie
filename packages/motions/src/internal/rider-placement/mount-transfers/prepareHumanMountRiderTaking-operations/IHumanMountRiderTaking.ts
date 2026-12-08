import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * Acquire the selected hand using this query's relaxed origin and current
 * grip.
 */
export type IHumanMountRiderTaking = Record<
  AutoMovieHumanSide,
  (
    grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
    closed: IAutoMovieMotionHumanPosture["joints"],
  ) => IAutoMovieMotionHumanMountRider.IHoldResult
>;
