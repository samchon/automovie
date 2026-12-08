import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import type { Moved } from "./Moved";

/**
 * The hand's shape by place, carried with the arm (`Reach.arm`'s `shape`):
 * open on a flat place and when stacking the hands behind the back, closed
 * under the chin and relaxed under an elbow. A crossed hand takes no shape of
 * its own: it keeps the shape it enters with and its digits close round the
 * other arm (`act`).
 */
export function shapeOf(
  place: Exclude<Moved, "crossed">,
): IAutoMovieMotionHumanHand.Shape {
  switch (place) {
    case "pocket":
    case "hip":
    case "claspedFront":
    case "claspedBehind":
    case "behindHead":
      return "flat";
    case "chinRest":
      return "fist";
    case "elbowSupport":
      return "relaxed";
  }
}
