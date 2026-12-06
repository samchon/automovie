import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { humanMotionDrives } from "../../held-stroke/humanMotionDrives";
import type { ISided } from "./ISided";

/**
 * Whether an action drives each hand.
 */
export function sidedDrives({
  motion,
}: Pick<IAutoMovieMotionHumanSegment.IOverlay, "motion">): ISided<boolean> {
  return {
    left: humanMotionDrives(motion, "left"),
    right: humanMotionDrives(motion, "right"),
  };
}
