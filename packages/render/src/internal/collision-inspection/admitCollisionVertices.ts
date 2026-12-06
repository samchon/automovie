import type { ICollisionSurfaceBudget } from "./ICollisionSurfaceBudget";

/** Charge a complete posed buffer before reading any of its vertices. */
export function admitCollisionVertices(
  budget: ICollisionSurfaceBudget,
  count: number,
): boolean {
  if (count > budget.posedVertices) return false;
  budget.posedVertices -= count;
  return true;
}
