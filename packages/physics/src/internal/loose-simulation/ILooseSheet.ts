import type { IAutoMovieRigLooseSheet } from "@automovie/interface";

import type { ILooseFabric } from "./ILooseFabric";
import type { ILooseFold } from "./ILooseFold";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseThread } from "./ILooseThread";

/** One sheet with everything that its shape without strain tells. */
export interface ILooseSheet extends ILooseMatter {
  /** What the rig declares. */
  readonly sheet: IAutoMovieRigLooseSheet;

  /** Material inherited by each triangle from its parent before cutting. */
  readonly fabrics: readonly ILooseFabric[];

  /** Square metres of each triangle without strain. */
  readonly areas: Float64Array;

  /**
   * How the places of the corners make up both stretches of a triangle: two numbers for each
   * corner, six for each triangle, per metre. Their sum with the places gives the direction of
   * the first thread, whose length is 1 without strain, and that across it.
   */
  readonly slopes: Float64Array;

  /** Neighbouring triangles that resist a bend. */
  readonly folds: readonly ILooseFold[];

  /**
   * For each triangle how the folds make up its curvature along the thread, mixed and across, per
   * metre for each radian.
   */
  readonly curvatures: readonly (readonly ILooseSheet.ICurvature[])[];

  /** Edges that follow each other along both threads. */
  readonly threads: readonly ILooseThread[];

  /** Triangles without an edge along the first thread, and those without one across it. */
  readonly single: readonly [readonly number[], readonly number[]];
}
export namespace ILooseSheet {
  /** The share of a fold in the curvature of a triangle. */
  export interface ICurvature {
    /** Number of the fold. */
    readonly fold: number;

    /** Share along the first thread. */
    readonly xx: number;

    /** Mixed share. */
    readonly xy: number;

    /** Share across it. */
    readonly yy: number;
  }
}
