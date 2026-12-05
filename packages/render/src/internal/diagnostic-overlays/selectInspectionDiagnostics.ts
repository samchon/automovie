import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type { AutoMovieRenderInspectionMarks } from "../../scene/AutoMovieRenderInspectionMarks";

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
  ): string {
    return JSON.stringify([owner, row.check, row.key]);
  }
  const byFinding: Map<string, IAutoMovieInspectionDiagnostics.IEpisode[]> = new Map();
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

/**
 * Both records join consecutive samples of one scope, so they share a sample
 * exactly when their clock intervals meet. The film clock dates every sample,
 * including an off-grid one without an output frame. The first witness can
 * precede its enclosing sample but lies after the sample before it, so it
 * still bounds the episode's first sample from below.
 */
function sharesSample(
  range: IAutoMovieInspectionDiagnostics.ICoverageRange,
  episode: IAutoMovieInspectionDiagnostics.IEpisode,
): boolean {
  return (
    episode.first.time.filmTime <= range.last.filmTime &&
    episode.last.filmTime >= range.first.filmTime
  );
}
