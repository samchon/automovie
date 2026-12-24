/** Scale-normalized time and barycentric/edge coordinate tolerances for interval CCD. */
export interface ITightInclusionTolerances {
  /** Normalized time-interval tolerance in [0, 1]. */
  readonly time: number;
  /** First spatial parameter tolerance (edge u or face barycentric u). */
  readonly u: number;
  /** Second spatial parameter tolerance (edge v or face barycentric v). */
  readonly v: number;
}
