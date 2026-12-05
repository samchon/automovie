import type { IAutoMovieBodyMeasure } from "@automovie/interface";

/**
 * What the popliteal height reads of a body.
 */
export interface IPopliteal {
  /**
   * The ankle height, the shank and the thigh's radius, metres.
   */
  measure: Pick<
    IAutoMovieBodyMeasure,
    "ankleHeight" | "shank" | "thighRadius"
  >;
}
