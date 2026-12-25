import type {
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

/** A model that moves on one clock, whatever kind of body it is. */
export interface IPlayedModel {
  /** The model at rest. */
  readonly model: IAutoMovieModel;

  /**
   * What moves it: the ids of the links of its rig in order, or of the parts of a model without
   * one. A part with a skin is no frame of its own, since the frames of its skin move it.
   */
  readonly frames: readonly string[];

  /** Seconds from its first pose to its last. */
  readonly duration: number;

  /** Seconds in which its motion may turn, in order, with both ends. */
  readonly times: readonly number[];

  /** Its frame at a second of [0, duration], as the package that moves it gives it. */
  read(seconds: number): IPlayedModel.IFrame;
}

/** What {@link IPlayedModel.read} gives. */
export namespace IPlayedModel {
  /** One pose. A field is absent when nothing of its kind moves. */
  export interface IFrame {
    /** Model to world, in metres. */
    readonly root: Pick<IAutoMovieTransform, "translation" | "rotation">;

    /**
     * Each link of the rig in the frame of its parent, in the rig's order. The root link lies in
     * the model's frame.
     */
    readonly links?: readonly Pick<IAutoMovieTransform, "translation" | "rotation">[];

    /** The parts in the model's frame and order. */
    readonly parts?: readonly IAutoMovieModelPart[];
  }
}
