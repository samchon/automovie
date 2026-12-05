import type { IInspectionSurface } from "./IInspectionSurface";

/**
 * The read surfaces and what was left out.
 */
export interface IInspectionSurfacesSnapshot {
  /**
   * One entry per read mesh, in traversal order.
   */
  surfaces: IInspectionSurface[];

  /**
   * Paths of drawn meshes that cannot be reproduced on the CPU.
   */
  skipped: string[];

  /**
   * Triangles counted against the budget.
   */
  triangles: number;
}
