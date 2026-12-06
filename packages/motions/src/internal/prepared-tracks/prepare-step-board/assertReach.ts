import type { AutoMovieHumanSide } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Apply the same short-step reach bound as the named dock crossing. */
export function assertReach(side: AutoMovieHumanSide, distance: number, maximum: number): void {
  if (distance <= maximum) return;
  throw new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "onto",
    value: distance,
    feasible: { kind: "range", minimum: 0, maximum, unit: "m" },
    reason: `the ${side} landing lies ${distance} m from its take-off`,
    fix: "bring the landing closer to the take-off at the boarding instants",
  });
}
