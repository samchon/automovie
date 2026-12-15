import type { IInspectionRaySurface } from "./IInspectionRaySurface";

/** Return a shorter upper bound to prune hits, or null to stop at a blocker. */
export interface IInspectionRayTraversal<T = IInspectionRaySurface> {
  (
    origin: readonly number[],
    direction: readonly number[],
    maximum: number,
    minimum: number | undefined,
    visit: (surface: T, far: number) => number | null,
  ): boolean;
}
