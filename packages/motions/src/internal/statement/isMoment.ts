import type { IAutoMovieInstantReference } from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";

/** Whether a time is given by a moment and not as seconds. */
export function isMoment(
  when: AutoMovieMotionWhen,
): when is IAutoMovieInstantReference {
  return typeof when === "object" &&
    (when.type === "instant" ||
    when.type === "edge" ||
    when.type === "between");
}
