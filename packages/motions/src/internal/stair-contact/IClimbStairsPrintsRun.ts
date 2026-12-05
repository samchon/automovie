import type {
  IAutoMovieMotionHumanClimbStairsFlight,
} from "@automovie/interface";

/**
 * Dimensions needed to fit the sole's heel along the flight.
 */
export type IClimbStairsPrintsRun = Pick<
  IAutoMovieMotionHumanClimbStairsFlight.IFlight,
  "first" | "tread" | "count"
>;
