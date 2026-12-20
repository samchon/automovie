import type { IAutoMovieCompilerMotion } from "@automovie/compiler";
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
  /** Write one resolved expression, pose and helper sample together. */
  readonly play: (input: IAutoMovieCompilerMotion.IRigPose) => IAutoMovieCompilerMotion.IRigSample;

  /** Apply a pose to the bound model instance. */
  readonly apply: IAutoMovieRenderModelInstance["applyPose"];

  /**
   * Replace the rig reader while retaining mesh and contact bindings.
   */
  readonly rebind: (
    skeleton: IAutoMovieSkeleton,
    restFrames?: Readonly<
      Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
    >,
  ) => void;
}
