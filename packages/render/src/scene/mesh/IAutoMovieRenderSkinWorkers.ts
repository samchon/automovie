/** Threads that `IAutoMovieRenderModelInstance.prepareMotion` solves a skin on. */
export interface IAutoMovieRenderSkinWorkers {
  /** How many threads solve at once. */
  readonly count: number;

  /** End the threads. A motion that is still being prepared fails. */
  close(): void;
}
