import type { IAutoMovieMotionTarget } from "@automovie/interface";

/**
 * The record of `IPersonTarget`'s site.
 */
type IPersonTarget = { kind: "person" };

/**
 * A target on a person: another performer's region.
 */
export type HumanTouchLimbPersonTarget = Extract<IAutoMovieMotionTarget, IPersonTarget>;
