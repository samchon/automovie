import type {
  IAutoMovieCompilerStaging,
  IAutoMovieSkinTrack,
  IAutoMovieStagedSampleBody,
  IAutoMovieStagingDemand,
} from "@automovie/interface";
import type { Object3D } from "three";

import type { IAutoMovieRenderBodyMotion } from "./IAutoMovieRenderBodyMotion";
import type { IAutoMovieRenderBodyPlayer } from "./IAutoMovieRenderBodyPlayer";

/** What writes the samples of one body onto its drawn model. */
export interface IAutoMovieRenderBodyBinding {
  /** The drawn model. */
  readonly object: Object3D;

  /** Links that nothing of the model rides, by id. They move and nothing shows it. */
  readonly bare: readonly string[];

  /**
   * Channels that no output of the model is known to carry, by id. One that only a
   * sink without a list of its names gets is among them.
   */
  readonly silent: readonly string[];

  /**
   * Find the link of the body that carries a node of the model rigidly, at every sample.
   *
   * It is `null` where the binding cannot tell: a node outside the model, one that a link of
   * the model's own rig moves, or a model whose binding also changes shapes or scales.
   */
  carrier(node: Object3D): string | null;

  /**
   * Draw one sample. A body that does not exist is hidden and nothing else is
   * written. The contacts, the correctives and the strain of its skins are solved for it, so
   * prepare a motion that is played.
   */
  write(sample: IAutoMovieStagedSampleBody): void;

  /**
   * Prepare what a motion leaves on the body, such as dents, waves and the matter that lies on
   * it. What is drawn does not change by it. With `skins`, ask the live compiler for each
   * requested sample that the given tracks do not already solve. Playback needs no compiler.
   */
  prepare(
    motion: IAutoMovieRenderBodyMotion,
    skins?: IAutoMovieRenderBodyBinding.ISkins,
  ): IAutoMovieRenderBodyPlayer;
}
export namespace IAutoMovieRenderBodyBinding {
  /** The live session and drawing inputs of the same snapshot as the motion. */
  export interface ISkins {
    /** The compiler's staging reader. Used only during preparation. */
    readonly staging: Pick<IAutoMovieCompilerStaging, "skins">;

    /** The staging and drawn model. The motion supplies the body id. */
    readonly request: Omit<IAutoMovieCompilerStaging.ISkinRequest, "body" | "interval">;

    /** All tracks already solved for the motion's playback interval, if available. */
    readonly tracks?: readonly IAutoMovieSkinTrack[];

    /** Exact exposure or seek times on the staging clock, in demand order. */
    readonly samples: readonly IAutoMovieStagingDemand.IPoint[];

    /**
     * Receive each new point answer with its findings, including refusals and partial results.
     * Reports follow the last read, in first-request order, before preparation returns.
     */
    readonly report: (
      request: IAutoMovieCompilerStaging.ISkinRequest,
      answer: ReturnType<IAutoMovieCompilerStaging["skins"]>,
    ) => void;
  }
}
