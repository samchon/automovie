import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/**
 * A coverage range while its last observed clock can still advance.
 */
export type IMutableCoverage = {
  -readonly [K in keyof IAutoMovieInspectionDiagnostics.ICoverageRange]: IAutoMovieInspectionDiagnostics.ICoverageRange[K];
};
