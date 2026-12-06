import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

export type WalkTempoRead = (
  ...args: [...Parameters<IAutoMovieMotionHumanActionPlan["posture"]>, film?: number]
) => ReturnType<IAutoMovieMotionHumanActionPlan["posture"]>;
