import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { STRIKING_RANGES } from "./STRIKING_RANGES";

/**
 * The striking discipline: every striking law's own cited range
 * (`STRIKING_RANGES`), which its commands read through the context.
 */
export const STRIKING_DISCIPLINE: IAutoMovieMotionHumanVariation.IDiscipline = {
  name: "striking",
  ranges: Object.values(STRIKING_RANGES),
};
