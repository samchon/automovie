import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One lower branch.
 */
export interface IBranch {
  /**
   * Its index from the lowest.
   */
  index: number;

  /** The id of the bar affordance from which this branch was read. */
  site: string;

  /**
   * The axis at the trunk face, world metres.
   */
  root: IAutoMovieVector3;

  /**
   * Unit direction out along it.
   */
  direction: IAutoMovieVector3;

  /**
   * Length from the trunk face, metres.
   */
  length: number;

  /**
   * Radius, metres.
   */
  radius: number;

  /**
   * The load it bears half its length out, newtons; unbounded when the tree
   * states none.
   */
  load: number;

  /**
   * The astride seat on its top, world metres.
   */
  seat: IAutoMovieVector3;
}
