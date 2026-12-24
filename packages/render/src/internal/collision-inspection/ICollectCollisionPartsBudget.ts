/**
 * The collection budget: posed vertices for exact bounds and surfaces, and an
 * optional part allowance. `null` is no limit.
 */
export interface ICollectCollisionPartsBudget {
  posedVertices: number | null;
  parts?: number | null;
}
