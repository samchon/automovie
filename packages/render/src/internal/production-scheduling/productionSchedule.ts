import type {
  IAutoMovieCompilerFilm,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import { statelessFilm } from "../compiler-services/statelessFilm";

/** Keep the findings of a usable schedule and the causes of a failed one. */
export function productionSchedule(
  production: IAutoMovieProductionReader,
): Extract<ReturnType<IAutoMovieCompilerFilm["schedule"]>, { success: true }> {
  const schedule: ReturnType<IAutoMovieCompilerFilm["schedule"]> =
    statelessFilm().schedule(production);
  if (!schedule.success)
    throw new Error(schedule.errors.map((error) => error.reason).join(" "), {
      cause: [...schedule.errors, ...(schedule.warnings ?? [])],
    });
  if (schedule.value.frames.length === 0)
    throw new Error("Expected at least one encoded frame.", { cause: schedule.warnings });
  return schedule;
}
