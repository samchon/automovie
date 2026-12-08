import type { IAutoMovieMotionHumanRest } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { PAIRED } from "./PAIRED";

/**
 * Refuse places that cannot be held together.
 * Parameter places: Both hands' places.
 * When a paired place names one hand only, or `elbowSupport` lacks the other
 * hand at `chinRest`.
 */
export function admit(
  left: IAutoMovieMotionHumanRest.Place,
  right: IAutoMovieMotionHumanRest.Place,
): void {
  for (const place of PAIRED)
    if ((left === place) !== (right === place))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "rest",
        value: place,
        reason: `${place} holds both hands; name it for both`,
        fix: `name ${place} for both hands`,
      });
  if (
    (left === "elbowSupport" && right !== "chinRest") ||
    (right === "elbowSupport" && left !== "chinRest")
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "rest",
      value: "elbowSupport",
      reason:
        "elbowSupport holds the other arm's elbow; the other hand must be at chinRest",
      fix: "put the other hand at chinRest",
    });
}
