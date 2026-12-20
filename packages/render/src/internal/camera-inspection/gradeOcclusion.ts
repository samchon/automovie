import { AutoMovieCompiler, type IAutoMovieCompilerFilm } from "@automovie/compiler";
import type { IAutoMovieCameraInspection } from "@automovie/interface";

/** Combine the observed framing with the film policy for measured visibility. */
export function gradeOcclusion(
  inspection: IAutoMovieCameraInspection,
): IAutoMovieCameraInspection.IResult {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const result: ReturnType<IAutoMovieCompilerFilm["occlusion"]> =
      compiler.film.occlusion(inspection);
    if (!result.success)
      throw new RangeError(result.errors.map((finding) => finding.reason).join(" "), {
        cause: result.errors,
      });
    return { framing: inspection.framing, occlusion: result.value };
  } finally {
    compiler.close();
  }
}
