import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/**
 * Types shared by the touch and its base selection.
 */
/**
 * The entry and optional carrier a base may read.
 */
export type IHumanTouchStanceContext = Pick<
  IAutoMovieMotionHumanActionContext,
  TouchStanceContext
>;

/*
 * The alternatives of `TouchStanceContext`'s site.
 */
type TouchStanceContext = "carrier" | "entry";
