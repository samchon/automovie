import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieFilmFrameClock, IAutoMovieProductionFrameRate } from "@automovie/interface";

/**
 * Count whole frames on the encoded grid.
 *
 * The requested duration rounds to the nearest frame. A nonpositive rate or
 * duration produces zero frames.
 *
 * @param fps The frame rate in frames per second.
 * @param durationSeconds The requested running time in seconds.
 * @returns The number of frames the encoder samples.
 * @throws When the count exceeds the safe integer range.
 */
export function countEncodedFrames(
  fps: number,
  durationSeconds: number,
): number {
  if (fps <= 0 || durationSeconds <= 0) return 0;

  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    return encodedGrid(compiler.film.clock, fps, durationSeconds).count;
  } finally {
    compiler.close();
  }
}

/** Admit the output ratio and length together for a complete encoded run. */
export function encodedGrid(
  clock: IAutoMovieFilmFrameClock,
  fps: number,
  durationSeconds: number,
): { rate: IAutoMovieProductionFrameRate; count: number } {
  const rate: ReturnType<IAutoMovieFilmFrameClock["rate"]> = clock.rate(fps);
  if (!rate.success)
    throw new RangeError("Invalid encoded frame rate", { cause: rate.errors });
  const count: ReturnType<IAutoMovieFilmFrameClock["frameCount"]> =
    clock.frameCount(durationSeconds, rate.value);
  if (!count.success)
    throw new RangeError("The encoded frame count must be a safe integer", { cause: count.errors });
  return { rate: rate.value, count: count.value };
}
