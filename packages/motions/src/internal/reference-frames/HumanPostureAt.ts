import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** The posture before the frame's action, on action seconds. */
export type HumanPostureAt = (t: number) => IAutoMovieMotionHumanPosture;
