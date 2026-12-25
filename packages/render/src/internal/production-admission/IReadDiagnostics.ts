import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/**
 * Read the prepared findings that concern one film second.
 *
 * `window` asks for those of an interval around it, and `exact` for those of the
 * second itself and not of its output frame.
 */
export interface IReadDiagnostics {
  (
    filmTime: number,
    window?: IAutoMovieInspectionDiagnostics.IInterval,
    exact?: boolean,
  ): Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">;
}
