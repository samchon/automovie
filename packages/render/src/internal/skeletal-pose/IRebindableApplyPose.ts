import type { IAutoMovieCompilerMotion } from "@automovie/compiler";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderModelMotion } from "../../scene/mesh/IAutoMovieRenderModelMotion";
import type { IAutoMovieRenderSkinWorkers } from "../../scene/mesh/IAutoMovieRenderSkinWorkers";

/**
 * Bound pose writer whose rest-dependent FK/helper readers can be rebound in
 * place after a `#5154` `applyShape` rig update without re-indexing skeleton
 * topology, traversing the scene graph or re-instantiating contact projectors.
 */
export interface IRebindableApplyPose {
  /** Write one resolved expression, pose and helper sample together. */
  readonly play: (
    input: IAutoMovieCompilerMotion.IRigPose,
  ) => IAutoMovieCompilerMotion.IRigSample;

  /**
   * Solve a motion's skin before it plays, and return its player.
   *
   * Without workers the motion is solved when this returns. With them it is
   * solved from its start on, and the player solves by itself what it plays
   * before that part is ready.
   */
  readonly prepare: (
    motion: IAutoMovieRenderModelMotion,
    workers?: IAutoMovieRenderSkinWorkers,
  ) => {
    readonly play: (
      input: IAutoMovieCompilerMotion.IRigPose,
      second: number,
    ) => void;
    readonly done: Promise<void>;

    /** Wait for the part up to a second. */
    readonly ready: (second: number) => Promise<void>;

    /** Stop solving. */
    readonly stop: () => void;
  };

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
