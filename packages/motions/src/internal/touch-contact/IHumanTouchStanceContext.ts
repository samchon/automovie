import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/** The entry and optional carrier used to select the touch's base. */
export type IHumanTouchStanceContext = Pick<
  IAutoMovieMotionHumanActionContext,
  TouchStanceContext
>;

/**
 * The alternatives of `TouchStanceContext`'s site.
 */
type TouchStanceContext = "carrier" | "entry";
