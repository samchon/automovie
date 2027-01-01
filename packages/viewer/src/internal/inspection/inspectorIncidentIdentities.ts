import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/** Stable grouping identities by observation object. */
export const INSPECTOR_INCIDENT_IDENTITIES: WeakMap<
  IAutoMovieInspectionDiagnostics.IObservation,
  object
> = new WeakMap();
