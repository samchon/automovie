import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { IReadDiagnostics } from "./IReadDiagnostics";
import { projectAttentionSpans } from "./projectAttentionSpans";
import { projectInspectionRefusal } from "./projectInspectionRefusal";
import { projectInspectionResult } from "./projectInspectionResult";

const CHECK: string = "attention-admission";

type Told = Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">;

/**
 * Judge where the bodies of one staged play keep still, once per mount, and show each
 * span at the pictures of the film that it covers.
 *
 * The compiled motion is judged body by body, whatever the bodies are. A request that
 * cannot be read is named at every picture, which is drawn all the same.
 */
export function prepareAttentionInspection(
  { entryId, paths, ...asked }: NonNullable<IAutoMovieRenderFilmProduction["inspectionAttention"]>,
  production: IAutoMovieProductionReader,
  frameAt: (second: number) => number,
): IReadDiagnostics {
  const staged: ReturnType<IAutoMovieProductionReader["staging"]> = production.staging(entryId);
  if (!staged.success) {
    const refused: Told = projectInspectionResult(CHECK, staged);
    return () => refused;
  }
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  let observed: ReturnType<IAutoMovieCompilerFilm["attention"]>;
  try {
    observed = compiler.film.attention({ ...asked, motion: staged.value.motion });
  } finally {
    compiler.close();
  }
  const spans: (IAutoMovieCompilerFilm.IAttentionSpan & { clipped: boolean })[] = [];
  const errors: IAutoMovieCompilerFinding[] = [];
  for (const span of observed.value ?? []) {
    const seen: ReturnType<IAutoMovieProductionReader["project"]> = production.project(
      entryId,
      { start: span.start, end: span.end },
    );
    if (!seen.success) errors.push(...seen.errors);
    if (seen.value)
      spans.push({
        ...span,
        start: seen.value.start,
        end: seen.value.end,
        clipped: seen.value.source.end < span.end,
      });
  }
  const told: readonly Told[] = [
    projectInspectionRefusal(CHECK, errors),
    projectInspectionResult(CHECK, observed),
  ];
  const read: IReadDiagnostics = projectAttentionSpans(spans, paths, frameAt);
  return (second, window, exact) => {
    const all: readonly Told[] = [...told, read(second, window, exact)];
    return {
      findings: all.flatMap(({ findings }) => findings),
      coverage: all.flatMap(({ coverage }) => coverage),
    };
  };
}
