import type {
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

/** The transfer clock and the root and foot tracks on both carriers. */
export interface IPreparedDock<Instant extends string> {
  phases: IAutoMovieMotionHumanPhases<Instant | "start" | "shift" | "end">;
  base: IAutoMovieMotionHumanPreparedPart;
}
