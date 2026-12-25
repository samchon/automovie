import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/** All coordinates of a body with loose joints, moved here or not, as its rig numbers them. */
export interface ILoosePose {
  /** The rig. */
  readonly rig: IAutoMovieResolvedRig;

  /** Number of each coordinate among those of the loose joints, or -1 for one that is not moved here. */
  readonly numbers: Int32Array;

  /** Radians or metres of one unit of each coordinate. */
  readonly units: Float64Array;

  /** Value of each one that stands, in its own unit. */
  readonly still: Float64Array;

  /**
   * Numbers of the couplings that push as bounds do: a sum with a range, and all that bind for a while or one way.
   * The others are relations.
   */
  readonly slack: readonly number[];

  /** Those that something leads and that a loose one depends on. */
  readonly led: readonly ILoosePose.ILed[];
}
export namespace ILoosePose {
  /** A coordinate with a known movement. */
  export interface ILed {
    readonly coordinate: number;

    readonly curve: IAutoMovieStagedCurve;
  }
}
