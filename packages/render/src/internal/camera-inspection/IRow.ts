import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/*
 * Independent diagnostic rows emitted by the placed camera observation.
 */
/**
 * A coverage row's identity before its outcome.
 */
export type IRow = Pick<
  IAutoMovieInspectionDiagnostics.ICoverage,
  "check" | "key" | "required"
>;
