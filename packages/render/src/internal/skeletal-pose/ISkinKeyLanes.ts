import type { AutoMovieGeometrySkinKeys } from "@automovie/geometry";

import type { ISkinKeyChoices } from "./ISkinKeyChoices";

/** A skin's key solver whose poses are solved at once on several threads. */
export interface ISkinKeyLanes {
  /** How many poses are worth solving at once. */
  readonly count: number;

  /**
   * Solve as `AutoMovieGeometrySkinKeys.ISolver.solve` does.
   *
   * @param needed Resolves once the pose is needed. The surface of one that is
   * solved ahead may wait for it.
   */
  readonly solve: (
    request: AutoMovieGeometrySkinKeys.IRequest,
    needed: Promise<void>,
  ) => Promise<AutoMovieGeometrySkinKeys.ISurface>;

  /** Compute the `shading` of a surface that `solve` gave for a request. */
  readonly shade: (
    request: AutoMovieGeometrySkinKeys.IRequest,
    surface: AutoMovieGeometrySkinKeys.ISurface,
  ) => Promise<Int16Array>;

  /** The choices of earlier motions, where a store keeps them. */
  readonly choices?: ISkinKeyChoices;

  /** End the motion's use of the skin, once. */
  readonly close: () => void;
}
