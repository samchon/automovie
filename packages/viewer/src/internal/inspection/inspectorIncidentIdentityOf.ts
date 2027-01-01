import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { INSPECTOR_INCIDENT_IDENTITIES } from "./inspectorIncidentIdentities";

/** The grouping token of an observation, created on first use. */
export function inspectorIncidentIdentityOf(
  observation: IAutoMovieInspectionDiagnostics.IObservation,
): object {
  let token: object | undefined = INSPECTOR_INCIDENT_IDENTITIES.get(observation);
  if (token === undefined) {
    token = {};
    INSPECTOR_INCIDENT_IDENTITIES.set(observation, token);
  }
  return token;
}
