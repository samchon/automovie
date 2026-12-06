import type { IAutoMovieMotionHumanReach } from "@automovie/interface";

/** What a measurement is prepared for, before its target and second. */
export type IHumanReachMeasuring = Omit<
  IAutoMovieMotionHumanReach.IMeasure,
  "target" | "time"
>;
