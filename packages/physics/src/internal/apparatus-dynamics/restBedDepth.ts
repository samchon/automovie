import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";

import type { IBedSpringLoad } from "./IBedSpringLoad";

/** Metres the bed sinks under a mass that rests on it. */
export function restBedDepth({ mass, linear, cubic }: IBedSpringLoad): number {
  const weight: number = mass * Gravity.STANDARD;
  // The force is convex and increasing, so Newton's method falls to the root
  // from the linear spring's depth, which is at or beyond it.
  let depth: number = weight / linear;
  for (;;) {
    const force: number = depth * (linear + cubic * depth * depth);
    const next: number = depth -
      (force -
      weight) / (linear +
      3 * cubic * depth * depth);
    if (next >= depth) return depth;
    depth = next;
  }
}
