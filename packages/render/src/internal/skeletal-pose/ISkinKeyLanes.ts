import type { AutoMovieGeometrySkinKeys } from "@automovie/geometry";

/** A skin's key solver whose poses are solved at once on several threads. */
export interface ISkinKeyLanes {
  /** How many poses are worth solving at once. */
  readonly count: number;

  /** Solve as `AutoMovieGeometrySkinKeys.ISolver.solve` does. */
  readonly solve: (
    ...input: Parameters<AutoMovieGeometrySkinKeys.ISolver["solve"]>
  ) => Promise<ReturnType<AutoMovieGeometrySkinKeys.ISolver["solve"]>>;

  /** Shade as `AutoMovieGeometrySkinKeys.ISolver.shade` does. */
  readonly shade: (
    ...input: Parameters<AutoMovieGeometrySkinKeys.ISolver["shade"]>
  ) => Promise<ReturnType<AutoMovieGeometrySkinKeys.ISolver["shade"]>>;

  /** Let the threads forget the skin. */
  readonly close: () => void;
}
