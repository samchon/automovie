import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";

import type { ICrossingDepth } from "./ICrossingDepth";
import type { ICrossingDirection } from "./ICrossingDirection";

/**
 * State a measured place with its labels and what is admitted between them.
 *
 * @param near The nearest place of the holder, which tells the depth and its rounding.
 */
export function describeCrossingPlace(
  { law, swapped }: Pick<ICrossingDirection, "law" | "swapped">,
  { distance: depth, error }: Pick<
    AutoMovieGeometryMeshInspectionOperations.INearestSurfacePoint,
    "distance" | "error"
  >,
  point: readonly [number, number, number],
  label: number | null,
  held: number | null,
): ICrossingDepth {
  const [labelA, labelB] = swapped ? [held, label] : [label, held];
  return { depth, error, allowed: law.allow(labelA, labelB), point, labelA, labelB };
}
