import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * A quarter turn about a contact frame's outward normal (+Y), taking its +Z to
 * -X: laid on that frame, the fingers point along the frame's -X.
 */
export const TOWARD_MINUS_X: IAutoMovieQuaternion = {
  x: 0,
  y: -Math.SQRT1_2,
  z: 0,
  w: Math.SQRT1_2,
};
