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
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const { clock } = compiler.film;
    const elapsed: number = Math.max(0, seconds - grid.origin);
    const passed: number = read(clock.frameCount(elapsed, grid.rate, "floor"));
    const at: number = read(clock.seconds(passed, grid.rate));
    if (direction === 1)
      return grid.origin + read(clock.seconds(passed + 1, grid.rate));
    return (
      grid.origin +
      (elapsed > at || passed === 0
        ? at
        : read(clock.seconds(passed - 1, grid.rate)))
    );
  } finally {
    compiler.close();
  }
}

/** The clock's value, or its findings as an error. */
function read(
  result: ReturnType<IAutoMovieCompilerFilm["clock"]["seconds"]>,
): number {
  if (result.success) return result.value;
  throw new Error(result.errors.map(({ reason }) => reason).join("\n"), {
    cause: result.errors,
  });
}
