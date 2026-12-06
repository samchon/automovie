import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";

/**
 * The timing and path skills used when a manner leaves consistency to the
 * performer.
 */
export type IMotionMannerVariationAxes = Pick<
  IAutoMovieMotionHumanSkill["axes"],
  "timing" | "path"
>;
