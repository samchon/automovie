/** The segments and points a set of inspection marks draws. */
export interface IBuildInspectionMarksCount {
  segments: number;
  points: number;

  /** Why the mark draws nothing. Absent for one that is drawn. */
  problem?: string;
}
