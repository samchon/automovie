import type { IAutoMovieInspectionPickHit } from "@automovie/interface";

/**
 * A hit with the triangle that breaks ties.
 */
export interface IPickInspectionOrdered {
  /**
   * Triangle ordinal within its surface.
   */
  triangle: number;

  /**
   * The reported hit.
   */
  hit: IAutoMovieInspectionPickHit;
}
