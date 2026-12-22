import type { IAutoMovieVector3 } from "@automovie/interface";

/** A corner of the region with the contact forces that balance the body there. */
export interface ISupportRegionCorner {
  /**
   * A place of the mass centre at the mean height of the contacts, metres. The
   * same forces balance every mass centre on the line of the total force.
   */
  readonly point: IAutoMovieVector3;

  /** One world force per contact, newtons, in the order of the contacts. */
  readonly forces: () => readonly IAutoMovieVector3[];
}
