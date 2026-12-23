import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import type { IViewerClock } from "./IViewerClock";
import type { IViewerClockStep } from "./IViewerClockStep";

/**
 * Ask the film clock where a clock stands after some wall time. The clock
 * itself stays as it is, so a caller commits the step only after it placed the
 * second.
 *
 * @param clock Clock to read.
 * @param wallSeconds Wall seconds since the clock's cursor held.
 * @returns The second to place, its limit side and the next declaration.
 * @throws {Error} With the film clock's findings as its cause.
 */
export function readViewerClock(
  clock: IViewerClock,
  wallSeconds: number,
): IViewerClockStep {
  clock.compiler ??= new AutoMovieCompiler();
  const { transport }: IViewerClock = clock;
  const result: ReturnType<IAutoMovieCompilerFilm["playback"]> =
    clock.compiler.film.playback(transport, wallSeconds);
  if (!result.success)
    throw new Error(result.errors.map((error) => error.reason).join("\n"), {
      cause: result.errors,
    });
  return {
    ...result.value,
    wrapped:
      result.value.next.playing &&
      transport.second + wallSeconds * transport.rate >= transport.interval[1],
  };
}
