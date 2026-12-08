import type { IAutoMovieMotionHumanPlacedAction } from "@automovie/interface";

export type IPlacedWalk = Pick<IAutoMovieMotionHumanPlacedAction, "subject" | "motion" | "offset" | "entryTime" | "end">;
