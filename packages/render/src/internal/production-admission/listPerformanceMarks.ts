import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { IPerformanceMark } from "./IPerformanceMark";
import { PERFORMANCE_MARKS } from "./PERFORMANCE_MARKS";

/** The kinds of mark a film's performance can draw. */
export function listPerformanceMarks(
  performance: IAutoMovieRenderFilmProduction["performance"],
): readonly IPerformanceMark[] {
  return performance === undefined
    ? []
    : PERFORMANCE_MARKS.filter(
        ({ needs }: IPerformanceMark): boolean =>
          needs === undefined || performance[needs] !== undefined,
      );
}
