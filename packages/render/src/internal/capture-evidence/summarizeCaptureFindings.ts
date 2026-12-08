import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { compareInspectionFindings } from "../inspection-identity/compareInspectionFindings";
import type { ICaptureFindingSummary } from "./ICaptureFindingSummary";
import { captureFindingObligationKey } from "./captureFindingObligationKey";

/**
 * Group one round's episodes by identity, keeping the worst observation and
 * every episode's span.
 */
export function summarizeCaptureFindings(
  audit: IAutoMovieInspectionDiagnostics.IAudit,
): Map<string, ICaptureFindingSummary> {
  const output: Map<string, ICaptureFindingSummary> = new Map();
  for (const episode of audit.episodes) {
    const { finding }: IAutoMovieInspectionDiagnostics.IObservation =
      episode.worst;
    const identity: ICaptureFindingSummary["identity"] = {
      scope: episode.scope,
      check: finding.check,
      key: finding.key,
      code: finding.code,
      paths: [...finding.paths],
    };
    const key: string = JSON.stringify([
      identity.scope,
      identity.check,
      identity.key,
      identity.code,
      identity.paths,
    ]);
    const summary: ICaptureFindingSummary | undefined = output.get(key);
    if (summary === undefined) {
      output.set(key, {
        identity,
        obligation: captureFindingObligationKey(identity.scope, identity),
        worst: episode.worst,
        episodes: [episode],
      });
      continue;
    }

    // The earlier episode keeps a tie, as the reducer keeps the earlier witness.
    if (compareInspectionFindings(finding, summary.worst.finding) > 0)
      summary.worst = episode.worst;
    summary.episodes.push(episode);
  }
  return output;
}
