/** Nearest triangle search result on a posed triangle hierarchy. */
export interface INearestSurfaceTriangle {
  /** Euclidean distance from the query point to the nearest triangle, or Infinity. */
  readonly nearest: number;

  /** First vertex index of the nearest triangle, or -1 if none fit within the cutoff. */
  readonly owner: number;

  /** Number of the nearest triangle, or -1 if none fit within the cutoff. */
  readonly ordinal: number;
}
