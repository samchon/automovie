import type { IAutoMovieRenderSkinKeyStore } from "./IAutoMovieRenderSkinKeyStore";
import type { IAutoMovieRenderSkinWorkerPort } from "./IAutoMovieRenderSkinWorkerPort";

/** What `AutoMovieRenderSkinWorkers.open` starts. */
export interface IAutoMovieRenderSkinWorkersProps {
  /** Start one thread whose program calls `AutoMovieGeometrySkinKeys.serve`. */
  create(): IAutoMovieRenderSkinWorkerPort;

  /**
   * How many threads run. By default half of the machine's hardware threads and
   * at most four: each thread holds the skin's prepared tables, and the order in
   * which keys are found leaves more threads little to do.
   */
  readonly count?: number;

  /** Keep solved poses here, and start no thread while it holds every one. */
  readonly store?: IAutoMovieRenderSkinKeyStore;
}
