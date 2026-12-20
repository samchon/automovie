import { AutoMovieCompiler, type IAutoMovieCompilerFilm } from "@automovie/compiler";
import type { IAutoMovieDeliveryCrop } from "@automovie/interface";

/** Admit a display gate before mutating or reporting a Three camera. */
export function resolveSceneCrop(crop?: IAutoMovieDeliveryCrop): IAutoMovieCompilerFilm.ICrop {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const result: ReturnType<IAutoMovieCompilerFilm["crop"]> = compiler.film.crop(crop);
    if (!result.success)
      throw new RangeError(result.errors.map((finding) => finding.reason).join(" "), {
        cause: result.errors,
      });
    return result.value;
  } finally {
    compiler.close();
  }
}
