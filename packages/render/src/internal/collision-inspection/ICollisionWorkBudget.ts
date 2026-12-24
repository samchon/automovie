/**
 * Work a collision check may still spend, by kind. `null` or an absent kind has
 * no limit.
 */
export interface ICollisionWorkBudget {
  /** Pair visits, contact queries and witness comparisons. */
  comparisons?: number | null;

  /** Vertices posed for exact skin bounds and drawn surfaces. */
  posedVertices?: number | null;

  /** Triangle visits on closed surfaces. */
  surfaceTriangles?: number | null;

  /** Elementary intervals of source-certified motion. */
  sweptCells?: number | null;

  /** Extra instants placed. */
  placements?: number | null;

  /** Collected parts. */
  parts?: number | null;
}
