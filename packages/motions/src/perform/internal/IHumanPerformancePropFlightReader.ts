import type { IAutoMovieMotionHumanPropReader } from "@automovie/interface";

import { HUMAN_PERFORMANCE_PROP_FLIGHT } from "./HUMAN_PERFORMANCE_PROP_FLIGHT";
import type { IHumanPropFlightOwnership } from "./IHumanPropFlightOwnership";

/** A native placement reader can prepare the metadata for one search. */
export interface IHumanPerformancePropFlightReader
  extends IAutoMovieMotionHumanPropReader {
  [HUMAN_PERFORMANCE_PROP_FLIGHT]?: () => IHumanPropFlightOwnership | undefined;
}
