import type { IFrameBound } from "./IFrameBound";

/** A stated frame whose origin has a bounded speed. */
export interface IFrameBounder<T = IFrameBound> {
  /** Whether its turning is bounded too. */
  readonly turns: boolean;

  /**
   * Bound it over a time in which no curve that places it has a knot.
   *
   * @param links Gives the bound of a link of a body over that time.
   */
  readonly read: (from: number, to: number, links: (body: number, link: number) => T) => T;
}
