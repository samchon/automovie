import type { IAutoMovieWorkObserver } from "@automovie/interface";

/** Numeric storage shared for the lifetime of a request, sweep, comparison or fit. */
export interface ILooseWorkspace {
  /** Observer of the current solve. */
  readonly work: IAutoMovieWorkObserver;

  /** Retire mutable storage at a layout change, or at scope exit on interruption. */
  readonly retain: (bytes: number) => () => void;

  /** Reserve a numeric buffer of the given size in bytes. */
  readonly bytes: (count: number) => void;

  /** Reserve binary64 entries before allocation. Views share their buffer's reservation. */
  readonly doubles: (count: number) => void;
}
