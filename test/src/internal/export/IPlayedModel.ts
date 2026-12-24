import type {
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

/** A model that moves on one clock, whatever kind of body it is. */
export interface IPlayedModel {
  /** The model at rest. */
  readonly model: IAutoMovieModel;

  /** Seconds from its first pose to its last. */
  readonly duration: number;

  /** Seconds in which its motion may turn, in order, with both ends. */
  readonly times: readonly number[];

  /** Its frame at a second of [0, duration], as the package that moves it gives it. */
  read(seconds: number): IPlayedModel.IFrame;
}

export namespace IPlayedModel {
  /** One pose. A field is absent when nothing of its kind moves. */
  export interface IFrame {
    /** Model to world, in metres. */
    readonly root: Pick<IAutoMovieTransform, "translation" | "rotation">;

    /** Rotation of each bone of the skeleton in its parent's frame, in the skeleton's order. */
    readonly joints?: readonly IAutoMovieQuaternion[];

    /** The parts in the model's frame and order. */
    readonly parts?: readonly IAutoMovieModelPart[];
  }
}
