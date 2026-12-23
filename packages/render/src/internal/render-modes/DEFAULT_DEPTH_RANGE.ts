import type { IAutoMovieDepthRange } from "@automovie/interface";

import { DEPTH_NORMALIZATION_RANGE } from "./DEPTH_NORMALIZATION_RANGE";

/**
 * The range of a depth picture whose caller states none: the `linear` preset.
 * It is the present look of a single inspected picture. A film's depth channel
 * is measured over each shot instead.
 */
export const DEFAULT_DEPTH_RANGE: Readonly<IAutoMovieDepthRange> = {
  law: "linear",
  near: 0,
  far: DEPTH_NORMALIZATION_RANGE,
};
