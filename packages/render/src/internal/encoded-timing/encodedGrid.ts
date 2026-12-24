import type {
  IAutoMovieFilmFrameClock,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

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
