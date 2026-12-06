import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/** A detached packet and the settled inputs that produced it. */
export interface IStoredDrawInspection {
  readonly key: readonly (object | number | string | boolean | undefined)[];
  readonly diagnostics: IAutoMovieInspectionDiagnostics;
}
