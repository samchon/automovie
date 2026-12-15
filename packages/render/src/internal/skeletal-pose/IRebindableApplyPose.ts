import type {
  AutoMovieHumanoidBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";

/**
 * Bound pose writer whose rest-dependent FK/helper readers can be rebound in
 * place after a `#5154` `applyShape` rig update without re-indexing skeleton
 * topology, traversing the scene graph or re-instantiating contact projectors.
 */
export interface IRebindableApplyPose {
  /** Apply a pose to the bound model instance. */
  readonly apply: IAutoMovieRenderModelInstance["applyPose"];

  /**
   * Rebind only the rest-dependent pose readers (`resolve`, roll-helper rest
   * rotations, driver follow weights when `restFrames` changes, and helper
   * rest locals) in place over a patched skeleton definition.
   */
  readonly rebind: (
    skeleton: IAutoMovieSkeleton,
    restFrames?: Readonly<
      Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
    >,
  ) => void;
}
