import type { IAutoMovieMotionHumanPerformanceSoft } from "@automovie/interface";

/**
 * What a simulation gives: the hands that bear the prop, and the positions and
 * the loads by step.
 */
export type ISimulated = Pick<
  IAutoMovieMotionHumanPerformanceSoft.ISolved,
  "hands" | "steps" | "loads"
>;
