import type { IAutoMovieMotionHumanBend } from "@automovie/interface";

import type { Moved } from "./Moved";

/**
 * The elbow's bend preset by place (`AutoMovieMotionHumanBend`); crossed arms
 * bend toward the elbows `restCrossedArms` sets with their palms instead.
 */
export function elbowOf(
  place: Exclude<Moved, "crossed">,
): IAutoMovieMotionHumanBend.Arm {
  switch (place) {
    case "pocket":
      return "tucked";
    case "hip":
      return "akimbo";
    case "claspedFront":
      return "front";
    case "claspedBehind":
      return "behind";
    case "behindHead":
      return "raised";
    case "chinRest":
      return "forward";
    case "elbowSupport":
      return "folded";
  }
}
