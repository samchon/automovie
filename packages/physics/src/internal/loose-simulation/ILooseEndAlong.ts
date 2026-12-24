import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** A place at a length along a cord, which may change over time. */
export interface ILooseEndAlong {
  /** Metres of the cord without a strain from its first point to the place. */
  readonly at: IAutoMovieStagedCurve;

  /** The pieces of the cord as they are now, in their order along it. There is at least one. */
  readonly reaches: readonly ILooseEndAlong.IReach[];
}
export namespace ILooseEndAlong {
  /** One piece. */
  export interface IReach {
    /** Its number among all pieces. */
    readonly piece: number;

    /** Its first point among all points. */
    readonly a: number;

    /** Its second point. */
    readonly b: number;

    /** Metres along the cord at which it begins. */
    readonly from: number;

    /** Metres along the cord at which it ends. */
    readonly to: number;
  }
}
