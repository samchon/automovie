import type { ICollectCollisionPartsBudget } from "./ICollectCollisionPartsBudget";

/**
 * The budget of a world that keeps its parts, and so reads all of them, and of a drawn box,
 * whose few vertices are no work to ration.
 */
export const UNBOUNDED_COLLISION_BUDGET: ICollectCollisionPartsBudget = {
  posedVertices: null,
};
