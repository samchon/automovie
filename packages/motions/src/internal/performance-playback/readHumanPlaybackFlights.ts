import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPropFlight,
} from "@automovie/interface";

import { HumanPropFlight } from "../../perform/internal/HumanPropFlight";

/** Resolve the complete flight history without a sampling cutoff. */
export function readHumanPlaybackFlights(
  state: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): readonly IAutoMovieMotionHumanPropFlight.IFlight[] {
  return HumanPropFlight.prepareFlights(state, subject)();
}
