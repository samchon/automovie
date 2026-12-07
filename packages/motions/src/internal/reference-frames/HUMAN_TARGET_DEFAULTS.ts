import type { IAutoMovieMotionHumanTarget } from "@automovie/interface";

/**
 * Default places (provisional shares).
 *
 *   - `ahead`: at chest height most of an arm away, facing the performer; an
 *     offered hand, a push, a touch in the air;
 *   - `desk`: at desk height (720 mm for a 1.7 m person) a forearm away,
 *     facing up; a keyboard, a table top;
 *   - `floor`: on the floor a forearm ahead of the feet, facing up; a thing
 *     picked up or put down.
 */
export const HUMAN_TARGET_DEFAULTS: Readonly<
  Record<"ahead" | "desk" | "floor", IAutoMovieMotionHumanTarget.IDefault>
> = {
  ahead: { height: 0.72, range: 0.8, facing: "performer" },
  desk: { height: 0.42, range: 0.6, facing: "up" },
  floor: { height: 0, range: 0.6, facing: "up" },
};
