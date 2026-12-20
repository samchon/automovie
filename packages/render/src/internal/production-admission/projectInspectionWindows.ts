import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import type { IHandCustody } from "./IHandCustody";

/** Project the selected play once, keeping measurement duration on its original clock. */
export function projectInspectionWindows(
  source: Pick<IAutoMoviePerformanceReader, "interval" | "custody">,
  observations: readonly IAutoMovieCompilerFilm.IAttentionSpan[],
  play?: { production: IAutoMovieProductionReader; entryId: string },
): {
  windows: IHandCustody["windows"];
  spans: readonly (IAutoMovieCompilerFilm.IAttentionSpan & { clipped: boolean })[];
  errors: IAutoMovieCompilerFinding[];
} {
  const errors: IAutoMovieCompilerFinding[] = [];
  function project(interval: IAutoMovieMotionInterval): IAutoMovieProductionReader.IProjection | null {
    if (!play)
      return { ...interval, source: interval, endInclusive: interval.end === source.interval.end };
    const result = play.production.project(play.entryId, interval);
    if (!result.success) errors.push(...result.errors);
    return result.value;
  }
  const windows: IHandCustody["windows"][number][] = [];
  for (const { prop, carrier, site, bone, interval } of source.custody) {
    if (!((site === "gripLeft" && bone === "leftHand") ||
          (site === "gripRight" && bone === "rightHand"))) continue;
    const visible = project(interval);
    if (visible) windows.push({
      prop, carrier, site, start: visible.start, end: visible.end, endInclusive: visible.endInclusive,
    });
  }
  const spans: (IAutoMovieCompilerFilm.IAttentionSpan & { clipped: boolean })[] = [];
  for (const span of observations) {
    const visible = project({ start: span.start, end: span.end });
    if (visible) spans.push({
      ...span, start: visible.start, end: visible.end, clipped: visible.source.end < span.end,
    });
  }
  return { windows, spans, errors };
}
