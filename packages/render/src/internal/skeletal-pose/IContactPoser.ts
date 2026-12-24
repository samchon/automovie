import type { AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import type { IAutoMovieResolvedBone } from "@automovie/interface";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";

/**
 * Solve or replay one skin's displacement at a pose.
 *
 * It reads the weights of the morph targets from the influences of the drawn
 * meshes, which the pose is written to first.
 */
export interface IContactPoser {
  /** Solve the pose's displacement and draw it. */
  (
    resolved: readonly IAutoMovieResolvedBone[],
    onContact?: Parameters<IAutoMovieRenderModelInstance["applyPose"]>[1],
  ): void;

  /**
   * What the skin's keys are solved from. The same object until the shape
   * changes.
   */
  readonly source: () => AutoMovieGeometrySkinKeys.ISource;

  /** The request of a key at a pose, with the weights that are set. */
  readonly request: (
    resolved: readonly IAutoMovieResolvedBone[],
  ) => AutoMovieGeometrySkinKeys.IRequest;

  /** Draw the surface between two solved ones, `share` of the way to the second. */
  readonly replay: (
    from: AutoMovieGeometrySkinKeys.ISurface,
    to: AutoMovieGeometrySkinKeys.ISurface,
    share: number,
  ) => void;
}
