import type { IAutoMovieMotionHumanRefusal } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * Check the located refusal thrown during synchronous performance construction.
 *
 * @param task Performance construction to call.
 * @param expected Kind, axis and action required of the refusal.
 * @returns Whether subject a received the expected refusal with a positive
 * action instance and nonblank reason and repair text.
 */
export function motionHumanRefusal(
  task: () => unknown,
  expected: {
    kind: IAutoMovieMotionHumanRefusal.Kind;
    axis: string;
    act: string;
  },
): boolean {
  try {
    task();
    return false;
  } catch (error) {
    return (
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === expected.kind &&
      error.axis === expected.axis &&
      error.act === expected.act &&
      error.performer === "a" &&
      error.instance > 0 &&
      error.reason.trim().length > 0 &&
      error.fix.trim().length > 0 &&
      !/\bundefined\b/.test(`${error.reason} ${error.fix}`)
    );
  }
}
