import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

export interface ICaptureFindingCarriedObservations {
  earlier: IAutoMovieInspectionDiagnostics.IObservation;
  current: IAutoMovieInspectionDiagnostics.IObservation;
}
