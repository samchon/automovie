import type {
  IAutoMoviePose,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { ISkinKeyRequest } from "./ISkinKeyRequest";
import type { ISkinKeySource } from "./ISkinKeySource";
import type { ISkinSurface } from "./ISkinSurface";

/** Solve or replay one skin's displacement at a pose. */
export interface IContactPoser {
  /** Solve the pose's displacement and draw it. */
  (
    pose: IAutoMoviePose,
    resolved: readonly IAutoMovieResolvedBone[],
    onContact?: Parameters<IAutoMovieRenderModelInstance["applyPose"]>[1],
  ): void;

  /**
   * What the skin's keys are solved from. The same object until the shape
   * changes.
   */
  readonly source: () => ISkinKeySource;

  /** Resolve a pose, with the weights the face has set, to a key's request. */
  readonly request: (
    pose: IAutoMoviePose,
    resolved: readonly IAutoMovieResolvedBone[],
  ) => ISkinKeyRequest;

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
}
