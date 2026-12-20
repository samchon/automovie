import { AutoMovieCompiler } from "@automovie/compiler";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { projectAttentionSpans } from "./projectAttentionSpans";
import { projectInspectionRefusal } from "./projectInspectionRefusal";
import type { projectMotionDiagnostics } from "./projectMotionDiagnostics";

/** Inspect a retained performance once, preserving refusals for unavailable observations. */
export function detectHumanAttentionPose(
  request: NonNullable<IAutoMovieRenderFilmProduction["attention"]>,
  frameAt: (second: number) => number,
): ReturnType<typeof projectMotionDiagnostics> {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const result = compiler.film.attention(request.input);
    if (result.success)
      return projectAttentionSpans(result.value, request.paths, frameAt);
    const refused = projectInspectionRefusal("attention-pose-admission", result.errors);
    return () => refused;
  } finally {
    compiler.close();
  }
}
