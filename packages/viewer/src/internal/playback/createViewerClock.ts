import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import type { IViewerClock } from "./IViewerClock";

/**
 * Create a stopped film clock at the start of an interval, in real time and
 * without repetition. The caller changes any of it before or during playback.
 *
 * @param interval First and last second.
 * @param grid Frame grid held between frames, or null for continuous time.
 * @returns The clock.
 */
export function createViewerClock(
  interval: IAutoMovieCompilerFilm.ITransport["interval"],
  grid: IAutoMovieCompilerFilm.IGrid | null,
): IViewerClock {
  return {
    transport: {
      clock: "film",
      interval,
      second: interval[0],
      grid,
      rate: 1,
      mode: "once",
      playing: false,
    },
    jump: 0,
  };
}
