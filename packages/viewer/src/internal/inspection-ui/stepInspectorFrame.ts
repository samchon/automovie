import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerFilm } from "@automovie/interface";

/**
 * The frame boundary before or after a second, found on the film's own clock.
 *
 * A second between two frames steps back to the one it has passed and on to the
 * one it has not reached.
 *
 * @param grid Frame rate and the second of its first frame.
 * @param seconds The second stepped from.
 * @param direction Back or on.
 * @returns The boundary's second, never before the first frame.
 */
export function stepInspectorFrame(
  grid: IAutoMovieCompilerFilm.IGrid,
  seconds: number,
  direction: -1 | 1,
): number {
  const result: ReturnType<IAutoMovieCompilerFilm["clock"]["step"]> =
    AutoMovieCompiler.statelessFilm().clock.step(
      seconds,
      grid.rate,
      direction,
      grid.origin,
    );
  if (result.success) return result.value;
  throw new Error(result.errors.map(({ reason }) => reason).join("\n"), {
    cause: result.errors,
  });
}
