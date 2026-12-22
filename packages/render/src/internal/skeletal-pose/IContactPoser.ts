import type {
  IAutoMoviePose,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { ISkinSurface } from "./ISkinSurface";

/** Solve or replay one skin's displacement at a pose. */
export interface IContactPoser {
  /** Solve the pose's displacement and draw it. */
  (
    pose: IAutoMoviePose,
    resolved: readonly IAutoMovieResolvedBone[],
    onContact?: Parameters<IAutoMovieRenderModelInstance["applyPose"]>[1],
  ): void;

  /** Copy the last solved surface. */
  readonly surface: () => ISkinSurface;

  /**
   * Draw the surface between two solved ones, `share` of the way to the second.
   *
   * @param pose The drawn pose, which still drives the morph targets.
   */
  readonly replay: (
    pose: IAutoMoviePose,
    from: ISkinSurface,
    to: ISkinSurface,
    share: number,
  ) => void;

  /**
   * Largest distance of a surface from the line between two others, metres.
   *
   * @param share Where on the line, from 0 at `from` to 1 at `to`.
   */
  readonly miss: (
    from: ISkinSurface,
    to: ISkinSurface,
    share: number,
    solved: ISkinSurface,
  ) => number;
}
