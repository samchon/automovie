import type { IAutoMovieDirections } from "@automovie/interface";

import { OPEN } from "../statement/OPEN";
import { bounded } from "../statement/bounded";

/**
 * What an end holds on the skin: its place, and its normal within some degrees. It may turn about
 * that normal.
 *
 * A region of a body is round under the disc that marks it, so an end lies on it with a tilt.
 */
export function tilted(degrees: number): IAutoMovieDirections {
  return { turnX: bounded(degrees), turnY: OPEN, turnZ: bounded(degrees) };
}
