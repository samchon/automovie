import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { INSPECTOR_INCIDENT_IDENTITIES } from "./INSPECTOR_INCIDENT_IDENTITIES";
import { inspectorIncidentIdentityOf } from "./inspectorIncidentIdentityOf";

/** Give a revised observation the grouping token of the earlier opening. */
export function shareInspectorIncidentIdentity(
  earlier: IAutoMovieInspectionDiagnostics.IObservation,
  revised: IAutoMovieInspectionDiagnostics.IObservation,
): void {
  INSPECTOR_INCIDENT_IDENTITIES.set(revised, inspectorIncidentIdentityOf(earlier));
}
