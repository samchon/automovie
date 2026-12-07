import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IPreparedPostureClosed } from "../../prepared-track-sampling/IPreparedPostureClosed";

/**
 * The planted goals of every set closed, a later one's over an earlier one's.
 */
export function plantedOf(
  closed: readonly IPreparedPostureClosed[],
): IAutoMovieMotionHumanPosture["limbs"] {
  return Object.assign(
    {},
    ...closed.map(
      ({
        plants,
      }: IPreparedPostureClosed): IAutoMovieMotionHumanPosture["limbs"] =>
        plants,
    ),
  );
}
