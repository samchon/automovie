import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

/** The departure and deadline instants on a fixed action clock. */
export type HumanTravelClock = IAutoMovieMotionHumanPhases<
  "start" | "wait" | "move" | "hold" | "end"
>;
