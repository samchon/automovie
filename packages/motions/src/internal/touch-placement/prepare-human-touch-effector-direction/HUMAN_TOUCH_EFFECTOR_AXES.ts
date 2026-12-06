import type { AutoMovieMotionHumanTouchEffectorAxis } from "@automovie/interface";

/*
 * What touches in a touch: a hand surface, or the tip of a tool the hand holds,
 * stated in the hand's anatomical axes (where the fingers point, where the palm
 * faces and where the thumb points at rest) as shares of the hand's length, so
 * a held cup's rim or a spoon's bowl is placed on the mouth without a prop.
 * Also the effector's displayed point the verdicts read, the skin's stand-off
 * from the hand's own colliders and the arm goal that lays the effector on a
 * contact point.
 */

/**
 * The axes of AutoMovieMotionHumanTouchEffectorAxis, as data.
 */
export const HUMAN_TOUCH_EFFECTOR_AXES = [
  "fingers",
  "palm",
  "thumb",
  "grasp",
  "-fingers",
  "-palm",
  "-thumb",
  "-grasp",
] as const satisfies readonly NonNullable<AutoMovieMotionHumanTouchEffectorAxis>[];
