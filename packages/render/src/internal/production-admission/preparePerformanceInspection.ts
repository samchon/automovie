import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { IHandCustody } from "./IHandCustody";
import { projectAttentionSpans } from "./projectAttentionSpans";
import { projectInspectionRefusal } from "./projectInspectionRefusal";
import type { projectMotionDiagnostics } from "./projectMotionDiagnostics";

/** Select one retained play and project its inspection windows once per mount. */
export function preparePerformanceInspection(
  request: NonNullable<IAutoMovieRenderFilmProduction["inspectionPerformance"]>,
  production: IAutoMovieProductionReader | undefined,
  frameAt: (second: number) => number,
): { custody: IHandCustody; diagnostics: ReturnType<typeof projectMotionDiagnostics> } {
  const { source, attention, paths } = request;
  const windows: IHandCustody["windows"][number][] = [];
  const custody = { paths, windows };
  let performance: IAutoMoviePerformanceReader;
  if ("entryId" in source) {
    if (!production) throw new Error("An inspection entry requires retained playback.");
    const selected = production.performance(source.entryId);
    if (!selected.success) {
      const refused = projectInspectionRefusal("performance-admission", selected.errors);
      return { custody, diagnostics: () => refused };
    }
    performance = selected.value;
  } else performance = source.performance;
  const errors: IAutoMovieCompilerFinding[] = [];
  function project(interval: IAutoMovieMotionInterval): IAutoMovieProductionReader.IProjection | null {
    if (!("entryId" in source))
      return { ...interval, source: interval, endInclusive: interval.end === performance.interval.end };
    const result = production!.project(source.entryId, interval);
    if (!result.success) errors.push(...result.errors);
    return result.value;
  }
  for (const { prop, carrier, site, interval } of performance.custody) {
    if (site !== "gripLeft" && site !== "gripRight") continue;
    const visible = project(interval);
    if (visible) windows.push({ prop, carrier, site, start: visible.start, end: visible.end, endInclusive: visible.endInclusive });
  }
  const spans: (IAutoMovieCompilerFilm.IAttentionSpan & { clipped: boolean })[] = [];
  if (attention) {
    const compiler = new AutoMovieCompiler();
    try {
      const result = compiler.film.attention({ ...attention, performance });
      if (!result.success) errors.push(...result.errors);
      else for (const span of result.value) {
        const visible = project({ start: span.start, end: span.end });
        if (visible) spans.push({
          ...span, start: visible.start, end: visible.end, clipped: visible.source.end < span.end,
        });
      }
    } finally {
      compiler.close();
    }
  }
  const read: ReturnType<typeof projectMotionDiagnostics> = spans.length
    ? projectAttentionSpans(spans, paths, frameAt)
    : () => ({ findings: [], coverage: [] });
  if (!errors.length) return { custody, diagnostics: read };
  const refused = projectInspectionRefusal("performance-admission", errors);
  return {
    custody,
    diagnostics(second, window, exact) {
      const sample = read(second, window, exact);
      return {
        findings: [...refused.findings, ...sample.findings],
        coverage: [...refused.coverage, ...sample.coverage],
      };
    },
  };
}
