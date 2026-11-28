import type { IAutoMovieInspectionDiagnostics as Diagnostics } from "@automovie/interface";

import type { AutoMovieRenderInspectionMarks } from "../../AutoMovieRenderInspectionMarks";

/* Select display records by canonical paths without changing the source audit. */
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
    row: Pick<Diagnostics.ICoverage, "check" | "key">,
  ): boolean {
    return (
      (scope === undefined || scope === owner) &&
      (check === undefined || check === row.check) &&
      (key === undefined || key === row.key)
    );
  }
  const episodes: readonly Diagnostics.IEpisode[] =
    observations.episodes.filter(
      (episode) =>
        matches(episode.scope, episode.first.finding) &&
        selects(episode.first.finding.paths),
    );
  function address(
    owner: string,
    row: Pick<Diagnostics.ICoverage, "check" | "key">,
  ): string {
    return JSON.stringify([owner, row.check, row.key]);
  }
  const byFinding: Map<string, Diagnostics.IEpisode[]> = new Map();
  for (const episode of observations.episodes) {
    const identity = address(episode.scope, episode.first.finding);
    const previous = byFinding.get(identity);
    if (previous === undefined) byFinding.set(identity, [episode]);
    else previous.push(episode);
  }
  const coverage: AutoMovieRenderInspectionMarks.ISelectedCoverage[] = [];
  for (const range of observations.coverage) {
    const row = range.coverage;
    if (!matches(range.scope, row)) continue;
    const hasFindings: boolean =
      byFinding
        .get(address(range.scope, row))
        ?.some((episode) => sharesSample(range, episode)) ?? false;
    if (!selects(row.paths ?? [])) continue;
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

/*
 * Both records join consecutive samples of one scope, so they share a sample
 * exactly when their clock intervals meet. Sparse captures leave native gaps
 * inside an episode, so its sample count cannot recover its first frame. The
 * first witness can precede its enclosing sample but lies after the sample
 * before it, so it still bounds the episode's first sample from below.
 */
function sharesSample(
  range: Diagnostics.ICoverageRange,
  episode: Diagnostics.IEpisode,
): boolean {
  return (
    episode.first.time.filmSeconds <= range.last.filmSeconds &&
    episode.last.filmSeconds >= range.first.filmSeconds
  );
}
