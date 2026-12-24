import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { ICustodyWindows } from "./ICustodyWindows";
import { projectAttentionSpans } from "./projectAttentionSpans";
import { projectInspectionRefusal } from "./projectInspectionRefusal";
import { projectInspectionWindows } from "./projectInspectionWindows";
import type { projectMotionDiagnostics } from "./projectMotionDiagnostics";

/** Select one retained play and project its inspection windows once per mount. */
export function preparePerformanceInspection(
  request: NonNullable<IAutoMovieRenderFilmProduction["inspectionPerformance"]>,
  production: IAutoMovieProductionReader | undefined,
  frameAt: (second: number) => number,
): { custody: ICustodyWindows; diagnostics: ReturnType<typeof projectMotionDiagnostics> } {
  const { source, attention, paths } = request;
  let play: Parameters<typeof projectInspectionWindows>[2];
  let performance: IAutoMoviePerformanceReader;
  if ("entryId" in source) {
    if (!production)
      throw new Error("An inspection entry requires retained playback.");
    const selected = production.performance(source.entryId);
    if (!selected.success) {
      const refused = projectInspectionRefusal(
        "performance-admission",
        selected.errors,
      );
      return { custody: { paths, windows: [] }, diagnostics: () => refused };
    }
    play = { production, entryId: source.entryId };
    performance = selected.value;
  } else performance = source.performance;
  let observations: readonly IAutoMovieCompilerFilm.IAttentionSpan[] = [];
  let failures: readonly IAutoMovieCompilerFinding[] = [];
  if (attention) {
    const compiler = new AutoMovieCompiler();
    try {
      const result = compiler.film.attention({ ...attention, performance });
      if (result.success) observations = result.value;
      else failures = result.errors;
    } finally {
      compiler.close();
    }
  }
  const { windows, spans, errors } = projectInspectionWindows(
    performance,
    observations,
    play,
  );
  const custody = { paths, windows };
  errors.push(...failures);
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
