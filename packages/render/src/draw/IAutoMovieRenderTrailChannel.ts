import type { IAutoMovieInspectionTrailChannel } from "@automovie/interface";

import type { IAutoMovieRenderMotionTrailSource } from "./IAutoMovieRenderMotionTrailSource";

/**
 * One quantity its owner reads of an object along the object's trail, such as
 * the angle of a hinge, the depth of a hull or the phase of one leg.
 */
export type IAutoMovieRenderTrailChannel =
  | IAutoMovieRenderTrailChannel.IScalar
  | IAutoMovieRenderTrailChannel.IVector
  | IAutoMovieRenderTrailChannel.IFrame
  | IAutoMovieRenderTrailChannel.IText;

/** The four ways a channel's values are written. */
export namespace IAutoMovieRenderTrailChannel {
  /** What every channel states. */
  export interface IBase<Value> {
    /** Who owns the quantity, named when two owners choose one id. */
    readonly owner: string;

    /** Inspection path of the object the quantity belongs to. */
    readonly path: string;

    /** The channel's id, unique among the channels of its path. */
    readonly id: string;

    /** The quantity's name for a person. */
    readonly label: string;

    /** Unit of the numbers, `1` for a pure number and empty for text. */
    readonly unit: string;

    /** Smallest step of a number that has a meaning, in the channel's unit. */
    readonly resolution?: number;

    /**
     * Read the quantity at one placed sample, or null when there is none. Read
     * synchronously without placing another pose or changing the scene.
     */
    readonly read: (
      sample: IAutoMovieRenderMotionTrailSource.ISample,
    ) => Value | null;
  }

  /** One number, such as an angle or a speed. */
  export interface IScalar extends IBase<number> {
    /** Discriminates a number. */
    readonly type: "scalar";
  }

  /** Three components, such as a velocity or a direction. */
  export interface IVector
    extends IBase<
      NonNullable<IAutoMovieInspectionTrailChannel.IVector["values"][number]>
    > {
    /** Discriminates three components. */
    readonly type: "vector";

    /** Whether the components follow the world's axes or the object's own. */
    readonly space: IAutoMovieInspectionTrailChannel.IVector["space"];
  }

  /** A position with a rotation in world axes. */
  export interface IFrame
    extends IBase<IAutoMovieInspectionTrailChannel.IPlace> {
    /** Discriminates a position with a rotation. */
    readonly type: "frame";
  }

  /** Words, such as the name of a state. */
  export interface IText extends IBase<string> {
    /** Discriminates words. */
    readonly type: "text";
  }
}
