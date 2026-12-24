import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/** Measures the drawings of one picture and judges them by the stated limits. */
export interface IPictureBudget {
  /** Measure one drawing; a picture may need several. */
  readonly draw: <Output>(draw: () => Output) => Output;

  /** Measure one drawing that waits for its subject in between. */
  readonly prepare: <Output>(draw: () => Promise<Output>) => Promise<Output>;

  /** Add the verdicts to the picture's diagnostics once the GPU has answered. */
  readonly judge: (
    packet: IAutoMovieInspectionDiagnostics | undefined,
    scope: string,
    time: IAutoMovieInspectionDiagnostics.ITime,
  ) => Promise<IAutoMovieInspectionDiagnostics>;
}
