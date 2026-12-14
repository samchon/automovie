import type {
  IAutoMovieActingRhythmError,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanVerdicts,
} from "@automovie/interface";

/** Read the prepared findings on the displayed film clock. */
export function readPreparedHumanMotion(
  source: Pick<IAutoMovieMotionHumanVerdicts.ISource, "performance" | "start" | "end">,
): (IAutoMovieMotionError | IAutoMovieActingRhythmError)[] {
  const { performance } = source;
  const start: number = source.start ?? 0;
  const end: number = source.end ?? performance.end;
  const diagnostics: (IAutoMovieMotionError | IAutoMovieActingRhythmError)[] = [];
  for (const finding of [
    ...(performance.errors ?? []),
    ...(performance.warnings ?? []),
  ]) {
    const filmTime: number | undefined = finding.location?.filmTime;
    if (filmTime === undefined) diagnostics.push(finding);
    else if (start <= filmTime && filmTime <= end)
      diagnostics.push({ ...finding, location: { ...finding.location, filmTime: filmTime - start } });
  }
  return diagnostics;
}
