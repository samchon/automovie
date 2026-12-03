import type {
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropLaunch,
} from "@automovie/interface";

/** A placed prop's provisional launch history is available for one solve. */
export const HUMAN_PERFORMANCE_PROP_FLIGHT: unique symbol = Symbol(
  "humanPerformancePropFlight",
);

/** The publication owning the prop at a film second. */
export type HumanPropLaunchRead = (
  time: number,
) => IAutoMovieMotionPropLaunch | undefined;

/** An ownership snapshot and its bounded physical admission. */
export interface IHumanPropFlightOwnership {
  launchAt: HumanPropLaunchRead;
  admit(through: number): HumanPropLaunchRead;
}

/** A native placement reader can prepare the metadata for one search. */
export interface IHumanPerformancePropFlightReader
  extends IAutoMovieMotionHumanPropReader {
  [HUMAN_PERFORMANCE_PROP_FLIGHT]?: () => IHumanPropFlightOwnership | undefined;
}
