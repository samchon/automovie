import type {
  IAutoMovieCaptureFindingDiff,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

export interface ICaptureFindingUncovered {
  cause: IAutoMovieCaptureFindingDiff.Cause;

  uncovered: IAutoMovieInspectionDiagnostics.IInterval[];
}
