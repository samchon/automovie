import type { ICollectCollisionPartsBudget } from "./ICollectCollisionPartsBudget";

/** The budget of a world that keeps its parts, and so reads all of them. */
export const UNBOUNDED_COLLISION_BUDGET: ICollectCollisionPartsBudget = {
  posedVertices: null,
};
