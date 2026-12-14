import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieMotionHumanStrikingHeld } from "@automovie/interface";

import { prepareStrikingHeldPoint } from "./prepareStrikingHeldPoint";

/**
 * Measure the larger world displacement of the kept and working points. Use
 * the tool length for the second point when the two coincide.
 */
export function prepareStrikingHeldDeviation(
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  back: number,
): (
  fitted: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  asked: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
) => number {
  const behind: ReturnType<typeof prepareStrikingHeldPoint> = prepareStrikingHeldPoint(
    tool,
    back > 0 ? back : tool.length,
  );
  const working: ReturnType<typeof prepareStrikingHeldPoint> = prepareStrikingHeldPoint(
    tool,
    0,
  );
  return (
    fitted: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    asked: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  ): number =>
    Math.max(
      AutoMovieCoreVector3.distance(behind(fitted), behind(asked)),
      AutoMovieCoreVector3.distance(working(fitted), working(asked)),
    );
}
