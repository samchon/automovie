import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieFilmFrameClock } from "@automovie/interface";

import { encodedGrid } from "./countEncodedFrames";

/** Derive each second from its integer index to avoid accumulated rounding. */
export function buildEncodedFrameTimes(
  fps: number,
  durationSeconds: number,
): number[] {
  if (fps <= 0 || durationSeconds <= 0) return [];
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const clock: IAutoMovieFilmFrameClock = compiler.film.clock;
    const { rate, count }: ReturnType<typeof encodedGrid> = encodedGrid(clock, fps, durationSeconds);
    return Array.from({ length: count }, (_: unknown, index: number): number => {
      const time: ReturnType<IAutoMovieFilmFrameClock["seconds"]> = clock.seconds(index, rate);
      if (!time.success) throw new RangeError("Invalid encoded frame", { cause: time.errors });
      return time.value;
    });
  } finally {
    compiler.close();
  }
}
