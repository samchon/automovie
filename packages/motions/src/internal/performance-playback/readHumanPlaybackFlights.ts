import type {
  IAutoMovieMotionHumanPropFlight,
} from "@automovie/interface";

import { prepareFlights as humanPropFlightPrepareFlights } from "../human-performance-reading/human-prop-flight/prepareFlights";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/** Resolve the complete flight history without a sampling cutoff. */
export function readHumanPlaybackFlights(
  state: IHumanPerformanceState,
  subject: string,
): readonly IAutoMovieMotionHumanPropFlight.IFlight[] {
  return humanPropFlightPrepareFlights(state, subject)();
}
