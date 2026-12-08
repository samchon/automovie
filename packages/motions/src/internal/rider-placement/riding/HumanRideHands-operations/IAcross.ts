import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanMountRider,
} from "@automovie/interface";

/**
 * The side of the axis each hand's fingers lie on, once taken.
 */
export type IAcross = Partial<
  Record<
    AutoMovieHumanSide,
    NonNullable<IAutoMovieMotionHumanMountRider.IHoldGrip["across"]>
  >
>;
