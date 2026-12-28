/** Physical display tessellation limits for an observed coefficient atlas. */
export interface IAutoMovieRecoveryAtlasTessellation {
  /** Physical tessellation tolerance, millimetres. */
  toleranceMm: number;

  /** Maximum tessellation cell population. */
  maxCells: number;

  /** Maximum emitted vertex population. */
  maxVertices: number;

  /**
   * What becomes of a cell that the budget leaves above the tolerance: its coarse
   * triangles or a hole. Omission leaves the hole.
   */
  cellBudgetPolicy?: "retain-coarse" | "omit-unresolved";
}
