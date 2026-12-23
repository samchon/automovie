import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerFilm } from "@automovie/interface";

/**
 * The state of every clock of the package: the film clock's own declaration
 * and the count of its discontinuities. The declaration is replaced, never
 * changed.
 */
export interface IViewerClock {
  /** Opened while the clock runs and closed when it stops. */
  compiler?: AutoMovieCompiler;

  /** Clock domain, interval, cursor, last placement, grid, rate and mode. */
  transport: IAutoMovieCompilerFilm.ITransport;

  /** Seeks to another second, restarts and loop wraps so far. */
  jump: number;
}
