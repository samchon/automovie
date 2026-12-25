import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

import type { IStatelessCompilerFilm } from "../compiler-services/IStatelessCompilerFilm";
import { statelessFilm } from "../compiler-services/statelessFilm";

/** Use one admitted output clock for a synchronous presentation request. */
export function withFrameGrid<T>(
  input: number | IAutoMovieProductionFrameRate,
  read: (grid: IFrameGrid, film: IStatelessCompilerFilm) => T,
): T {
  const film: IStatelessCompilerFilm = statelessFilm();
  const clock = film.clock;
  const rate = typeof input === "number" ? clock.rate(input).value : input;
  if (!rate) throw new RangeError("Invalid presentation rate");
  return read({
    frame(seconds, rounding = "nearest"): number {
      if (seconds === 0) return 0;
      const result = clock.frameCount(seconds, rate, rounding);
      if (!result.success)
        throw new RangeError(result.errors[0]!.reason, { cause: result.errors });
      return result.value;
    },
    exact(seconds): number | null {
      return seconds === 0 ? 0 : clock.frameCount(seconds, rate, "exact").value;
    },
    seconds(index): number {
      const result = clock.seconds(index, rate);
      if (!result.success)
        throw new RangeError(result.errors[0]!.reason, { cause: result.errors });
      return result.value;
    },
  }, film);
}

interface IFrameGrid {
  frame(seconds: number, rounding?: "nearest" | "floor" | "ceiling"): number;
  exact(seconds: number): number | null;
  seconds(index: number): number;
}
