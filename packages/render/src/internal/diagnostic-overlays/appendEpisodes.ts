import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { ITupleMap } from "../inspection-identity/ITupleMap";
import { compareInspectionFindings } from "../inspection-identity/compareInspectionFindings";
import { createTupleMap } from "../inspection-identity/createTupleMap";
import { sameInspectionShotClock } from "../inspection-identity/sameInspectionShotClock";
import type { IMutableCoverage } from "./IMutableCoverage";
import type { IMutableEpisode } from "./IMutableEpisode";
import type { IOpenScope } from "./IOpenScope";
import { createInspectionMarkCoverageKey } from "./createInspectionMarkCoverageKey";

/**
 * Extend witnessed episodes only if this and the preceding sample checked the
 * evidence.
 *
 * @returns The episodes that a next sample can extend, and the episode of each
 *   finding in order.
 */
export function appendEpisodes(
  packet: IAutoMovieInspectionDiagnostics,
  coverage: ReadonlyMap<string, IMutableCoverage>,
  adjacent: IOpenScope | undefined,
  output: IMutableEpisode[],
): Pick<IOpenScope, "episodes" | "found"> {
  const episodes: ITupleMap<IMutableEpisode> = createTupleMap();
  const found: IMutableEpisode[] = [];
  const named: ITupleMap<true> = createTupleMap();
  for (const finding of packet.findings) {
    const key: ITupleMap.Key = [
      finding.check,
      finding.key,
      finding.code,
      ...finding.paths,
    ];
    if (named.get(key) !== undefined)
      throw new Error(
        "Inspection sample has duplicate evidence for one finding.",
      );
    named.set(key, true);

    const observation: IAutoMovieInspectionDiagnostics.IObservation = {
      time: finding.witness.time ?? packet.time,
      finding,
    };
    const sampledShotClock: boolean =
      observation.time.shot === undefined ||
      sameInspectionShotClock(observation.time, packet.time);
    const checked: boolean =
      coverage.get(createInspectionMarkCoverageKey(finding))?.coverage.success ===
        true;
    const previous: IMutableEpisode | undefined = checked
      ? adjacent?.episodes.get(key)
      : undefined;
    if (previous !== undefined) {
      const worst: IAutoMovieInspectionDiagnostics.IObservation = previous.worst;
      const comparison: number = compareInspectionFindings(
        finding,
        worst.finding,
      );
      if (comparison > 0) previous.worst = observation;
      else if (
        comparison === 0 &&
        worst.finding.witness.point === undefined &&
        finding.witness.point !== undefined &&
        finding.witness.time !== undefined &&
        worst.finding.witness.time !== undefined &&
        worst.time.filmTime === observation.time.filmTime &&
        sameInspectionShotClock(worst.time, observation.time)
      )
        previous.worst = {
          ...worst,
          finding: {
            ...worst.finding,
            witness: { ...worst.finding.witness, point: finding.witness.point },
          },
        };
      previous.last = packet.time;
      ++previous.samples;
      if (!sampledShotClock) previous.sampledShotClock = false;
      episodes.set(key, previous);
      found.push(previous);
      continue;
    }

    const episode: IMutableEpisode = {
      scope: packet.scope,
      first: observation,
      ...(observation.time.filmTime === packet.time.filmTime
        ? {}
        : { firstSample: packet.time }),
      worst: observation,
      last: packet.time,
      samples: 1,
      sampledShotClock,
    };
    output.push(episode);
    found.push(episode);
    if (checked) episodes.set(key, episode);
  }
  return { episodes, found };
}
