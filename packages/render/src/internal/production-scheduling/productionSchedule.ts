import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieProductionReader,
} from "@automovie/interface";

/** Detach only the encoded frames while the production reader remains live. */
export function productionSchedule(
  production: IAutoMovieProductionReader,
): IAutoMovieCompilerFilm.ISchedule {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const schedule: ReturnType<typeof compiler.film.schedule> = compiler.film.schedule(
      production,
    );
    if (!schedule.success)
      throw new Error(schedule.errors.map((error) => error.reason).join(" "), { cause: schedule.errors });
    if (schedule.value.frames.length === 0)
      throw new Error("Expected at least one encoded frame.");
    return schedule.value;
  } finally {
    compiler.close();
  }
}
