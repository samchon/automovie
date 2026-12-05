import type { ICollisionWitnessBudget } from "./ICollisionWitnessBudget";

/** Reserve the full bound on triangle visits before starting a scan. */
export function spendTriangles(
  budget: ICollisionWitnessBudget,
  visits: number,
): boolean {
  if (budget.surfaceTriangles < visits) return false;
  budget.surfaceTriangles -= visits;
  return true;
}
