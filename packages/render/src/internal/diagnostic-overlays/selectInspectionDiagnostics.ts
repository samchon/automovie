import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { AutoMovieRenderInspectionMarks } from "../../scene/inspection/AutoMovieRenderInspectionMarks";
import type { ITupleMap } from "../inspection-identity/ITupleMap";
import { createTupleMap } from "../inspection-identity/createTupleMap";
import { sharesSample } from "./sharesSample";

/**
 * Select the original coverage and findings for named scene paths. Select
 * each path root on an exact segment boundary. A path query includes only
 * coverage the producer addressed. Layer-wide and older unlocated coverage
 * can be read by their checker and key without path selection.
 *
 * This reads retained facts. A checked-clear row means the input has a
 * checked result with no matched finding for that obligation in that scope.
 * The function does not fill time gaps or change the source audit.
 */
export function selectInspectionDiagnostics(
  props: AutoMovieRenderInspectionMarks.ISelectDiagnosticsProps,
): AutoMovieRenderInspectionMarks.ISelectedDiagnostics {
  const { observations, paths, scope, check, key } = props;
  function selects(owned: readonly string[]): boolean {
    return paths.every((path) =>
      owned.some(
        (candidate) =>
          candidate === path ||
          candidate.startsWith(path + "/") ||
          candidate.startsWith(path + ".children["),
      ),
    );
  }
  function matches(
    owner: string,
    row: Pick<IAutoMovieInspectionDiagnostics.ICoverage, "check" | "key">,
  ): boolean {
    return (
      (scope === undefined || scope === owner) &&
      (check === undefined || check === row.check) &&
      (key === undefined || key === row.key)
    );
  }
  const episodes: readonly IAutoMovieInspectionDiagnostics.IEpisode[] =
    observations.episodes.filter(
      (episode) =>
        matches(episode.scope, episode.first.finding) &&
        selects(episode.first.finding.paths),
    );
  function address(
    owner: string,
    row: Pick<IAutoMovieInspectionDiagnostics.ICoverage, "check" | "key">,
  ): ITupleMap.Key {
    return [owner, row.check, row.key];
  }
  const byFinding: ITupleMap<{
    episodes: IAutoMovieInspectionDiagnostics.IEpisode[];
    first: number;
    seconds: number;
  }> = createTupleMap();
  for (const episode of observations.episodes) {
    if (!matches(episode.scope, episode.first.finding)) continue;
    const identity: ITupleMap.Key = address(episode.scope, episode.first.finding);
    const previous = byFinding.get(identity);
    if (previous === undefined)
      byFinding.set(identity, { episodes: [episode], first: 0, seconds: -Infinity });
    else previous.episodes.push(episode);
  }
  const coverage: AutoMovieRenderInspectionMarks.ISelectedCoverage[] = [];
  for (const range of observations.coverage) {
    const row = range.coverage;
    if (!matches(range.scope, row) || !selects(row.paths ?? [])) continue;
    const group = row.success ? byFinding.get(address(range.scope, row)) : undefined;
    let hasFindings: boolean = false;
    if (group !== undefined) {
      // A file can be read out of order. Only forget expired prefixes while
      // moving forward, and keep overlapping episodes for the next range.
      const seconds: number = range.first.filmTime;
      if (seconds < group.seconds) group.first = 0;
      group.seconds = seconds;
      while (group.first < group.episodes.length &&
        group.episodes[group.first]!.last.filmTime < seconds)
        ++group.first;
      for (let i = group.first; i < group.episodes.length; ++i)
        if (sharesSample(range, group.episodes[i]!)) {
          hasFindings = true;
          break;
        }
    }
    coverage.push({
      range,
      status: row.success
        ? hasFindings
          ? "checked-with-findings"
          : "checked-clear"
        : row.type,
    });
  }
  return {
    coverage,
    episodes,
    totalCoverage: observations.coverage.length,
    totalEpisodes: observations.episodes.length,
  };
}
