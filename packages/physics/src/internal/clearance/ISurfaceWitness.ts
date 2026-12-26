import type { ISurfaceFrontier } from "./ISurfaceFrontier";

/** One facet against one stationary mesh during settling. */
export interface ISurfaceWitness {
  readonly tree: Float64Array;
  /** Offset of the obstacle triangle in the tree, or -1 before the first hit. */
  triangle: number;
  /** Barycentric coordinates on the sheet and the obstacle, in that order. */
  readonly weights: Float64Array;
  frontier?: ISurfaceFrontier;
}
