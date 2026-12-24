import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePerformanceReader,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { ICustodyWindows } from "./ICustodyWindows";
import { projectAttentionSpans } from "./projectAttentionSpans";
import { projectInspectionRefusal } from "./projectInspectionRefusal";
import { projectInspectionResult } from "./projectInspectionResult";
import { projectInspectionWindows } from "./projectInspectionWindows";
import type { projectMotionDiagnostics } from "./projectMotionDiagnostics";

const CHECK: string = "performance-admission";

type Told = Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">;

/**
 * Select one retained play and project its inspection windows once per mount.
 *
 * A staged play is judged on its compiled motion, body by body, whatever the bodies
 * are. Its holds are no windows here: the report of the staging says which pairs may
 * touch, and the bodies of the film permit them.
 */
export function preparePerformanceInspection(
  request: NonNullable<IAutoMovieRenderFilmProduction["inspectionPerformance"]>,
  production: IAutoMovieProductionReader | undefined,
  frameAt: (second: number) => number,
): { custody: ICustodyWindows; diagnostics: ReturnType<typeof projectMotionDiagnostics> } {
  const { source, attention, paths } = request;
  let play: Parameters<typeof projectInspectionWindows>[2];
  let subject: Pick<IAutoMoviePerformanceReader, "interval" | "custody">;
  let observe: (film: IAutoMovieCompilerFilm, asked: NonNullable<typeof attention>) => ReturnType<IAutoMovieCompilerFilm["attention"]>;
  if ("entryId" in source) {
    if (!production)
      throw new Error("An inspection entry requires retained playback.");
    const { entryId } = source;
    play = { production, entryId };
    const staged: ReturnType<IAutoMovieProductionReader["staging"]> = production.staging(entryId);
    if (staged.success) {
      const { motion } = staged.value;
      subject = { interval: motion.interval, custody: [] };
      // The bounds of the motion leave no gap between two seconds, so no period is asked for.
      observe = (film, { period: _period, ...asked }) => film.attention({ ...asked, motion });
    } else {
      const selected: ReturnType<IAutoMovieProductionReader["performance"]> = production.performance(entryId);
      if (!selected.success) {
        const refused: Told = projectInspectionResult(CHECK, selected);
        return { custody: { paths, windows: [] }, diagnostics: () => refused };
      }
      const { value: performance } = selected;
      subject = performance;
      observe = (film, asked) => film.attention({ ...asked, performance });
    }
  } else {
    const { performance } = source;
    subject = performance;
    observe = (film, asked) => film.attention({ ...asked, performance });
  }
  let observations: readonly IAutoMovieCompilerFilm.IAttentionSpan[] = [];
  let observed: Told = { findings: [], coverage: [] };
  if (attention) {
    const compiler = new AutoMovieCompiler();
    try {
      const result: ReturnType<IAutoMovieCompilerFilm["attention"]> = observe(
        compiler.film,
        attention,
      );
      observations = result.value ?? [];
      observed = projectInspectionResult(CHECK, result);
    } finally {
      compiler.close();
    }
  }
  const { windows, spans, errors } = projectInspectionWindows(
    subject,
    observations,
    play,
  );
  const custody: ICustodyWindows = { paths, windows };
  const lost: Told = projectInspectionRefusal(CHECK, errors);
  const read: ReturnType<typeof projectMotionDiagnostics> = spans.length
    ? projectAttentionSpans(spans, paths, frameAt)
    : () => ({ findings: [], coverage: [] });
  return {
    custody,
    diagnostics(second, window, exact) {
      const sample: Told = read(second, window, exact);
      return {
        findings: [...lost.findings, ...observed.findings, ...sample.findings],
        coverage: [...lost.coverage, ...observed.coverage, ...sample.coverage],
      };
    },
  };
}
