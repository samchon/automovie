import type {
  IAutoMovieCaptureCellRecord,
  IAutoMovieCaptureComparison,
  IAutoMovieCaptureRecord,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

/** Read one unambiguous retained cell without expanding every view's audit. */
export function readCapturePart(
  record: IAutoMovieCaptureRecord.IComparison,
  name: string,
  path: string,
): IAutoMovieCaptureComparison.IDetail | null {
  let row: IAutoMovieCaptureCellRecord | undefined;
  for (const candidate of record.rows)
    if (candidate.name === name) {
      if (row !== undefined) return null;
      row = candidate;
    }
  if (row?.success !== true) return null;
  const { inspection, time } = row;
  const audit: IAutoMovieInspectionDiagnostics.IAudit | undefined =
    inspection === undefined ? undefined : record.diagnostics;
  function includes(
    first: IAutoMovieInspectionDiagnostics.ITime,
    last: IAutoMovieInspectionDiagnostics.ITime,
    samples: number,
  ): boolean {
    if (first.filmTime > time.seconds || last.filmTime < time.seconds)
      return false;
    if (first.outputFrame === undefined || last.outputFrame === undefined)
      return samples === 1 && first.filmTime === time.seconds;
    return (
      time.frame !== null &&
      first.outputFrame <= time.frame &&
      time.frame <= last.outputFrame &&
      last.outputFrame - first.outputFrame + 1 === samples
    );
  }
  return {
    revision: record.revision ?? null,
    row,
    part:
      inspection?.model?.parts.find(
        (part: IAutoMovieInspectionDiagnostics.IPart): boolean => part.path === path,
      ) ?? null,
    episodes:
      audit?.episodes.filter(
        (episode: IAutoMovieInspectionDiagnostics.IEpisode): boolean =>
          episode.scope === inspection?.scope &&
          episode.first.finding.paths.includes(path) &&
          includes(episode.firstSample ?? episode.first.time, episode.last, episode.samples),
      ) ?? null,
    coverage:
      audit?.coverage.filter(
        (range: IAutoMovieInspectionDiagnostics.ICoverageRange): boolean =>
          range.scope === inspection?.scope &&
          range.coverage.paths?.includes(path) === true &&
          includes(range.first, range.last, range.samples),
      ) ?? null,
  };
}
