import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { ITupleMap } from "../inspection-identity/ITupleMap";
import { compareInspectionFindings } from "../inspection-identity/compareInspectionFindings";
import { createTupleMap } from "../inspection-identity/createTupleMap";
import type { ICaptureFindingSummary } from "./ICaptureFindingSummary";

/**
 * Group one round's episodes by identity, keeping the worst observation and
 * every episode's span. The summaries are held by their `address`.
 */
export function summarizeCaptureFindings(
  audit: IAutoMovieInspectionDiagnostics.IAudit,
): ITupleMap<ICaptureFindingSummary> {
  const output: ITupleMap<ICaptureFindingSummary> = createTupleMap();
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
    const obligation: ITupleMap.Key = [
      identity.scope,
      identity.check,
      identity.key,
    ];
    const address: ITupleMap.Key = [
      ...obligation,
      identity.code,
      ...identity.paths,
    ];
    const summary: ICaptureFindingSummary | undefined = output.get(address);
    if (summary === undefined) {
      output.set(address, {
        identity,
        address,
        obligation,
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
