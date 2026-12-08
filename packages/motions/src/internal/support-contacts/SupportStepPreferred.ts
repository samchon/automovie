import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { type SupportContactPlace } from "./SupportContactPlace";

/**
 * A stance's preferred posture over a key, by its places.
 */
export type SupportStepPreferred = (
  from: IAutoMovieMotionHumanPosture,
  place: SupportContactPlace,
) => IAutoMovieMotionHumanPosture;
