import type { IAutoMovieMotionHumanSpacecraftGlide } from "@automovie/interface";

/** The author's ramp and coast durations of a cabin transfer. */
export type IGlidePhases = Pick<IAutoMovieMotionHumanSpacecraftGlide, "ramp" | "coast">;
