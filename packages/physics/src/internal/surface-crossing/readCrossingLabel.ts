import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";

import type { ICrossingDirection } from "./ICrossingDirection";

/**
 * The label of a surface at a point of it: that of the corner which counts most there, the first
 * one on a tie, or `null` where the surface has no labels.
 */
export function readCrossingLabel(
  { heldLabels: labels, holder: { indices } }: Pick<ICrossingDirection, "heldLabels" | "holder">,
  {
    triangle,
    weights,
  }: Pick<AutoMovieGeometryMeshInspectionOperations.INearestSurfacePoint, "triangle" | "weights">,
): number | null {
  if (labels === null) return null;
  let corner: number = 0;
  for (let i: number = 1; i < 3; ++i) if (weights[i]! > weights[corner]!) corner = i;
  return labels[indices[3 * triangle + corner]!]!;
}
