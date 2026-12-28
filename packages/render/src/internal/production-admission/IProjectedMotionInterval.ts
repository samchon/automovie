import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/** A finding and its summary, indexed by their second and encoded frame bounds. */
export interface IProjectedMotionInterval {
  order: number;
  finding: IAutoMovieInspectionDiagnostics.IFinding;
  summary: IAutoMovieInspectionDiagnostics.IFinding;
  start: number;
  end: number;
  firstFrame: number;
  endFrame: number;
  witnessSecond: number | undefined;
  witnessFrame: number | undefined;
}
