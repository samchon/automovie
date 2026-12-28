import type * as THREE from "three";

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
   * The world box of each skipped mesh as `admit` accepted it, in their order.
   * `null` where no box is sure to hold what is drawn, or none was asked for.
   */
  skippedBoxes: (THREE.Box3 | null)[];

  /**
   * Triangles counted against the budget.
   */
  triangles: number;
}
