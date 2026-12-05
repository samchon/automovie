import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPropFlight,
} from "@automovie/interface";
import { prepareFlights as humanPropFlightPrepareFlights } from "../human-performance-reading/human-prop-flight/prepareFlights";

/** Resolve the complete flight history without a sampling cutoff. */
export function readHumanPlaybackFlights(
  state: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): readonly IAutoMovieMotionHumanPropFlight.IFlight[] {
  return humanPropFlightPrepareFlights(state, subject)();
}
