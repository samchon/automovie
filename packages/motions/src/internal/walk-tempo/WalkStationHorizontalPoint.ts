import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * Constants of walkStation.
 */

/**
 * The world axes which contribute to travelled ground distance.
 */
export type WalkStationHorizontalPoint = Pick<
  IAutoMovieVector3,
  "x" | "z"
>;
