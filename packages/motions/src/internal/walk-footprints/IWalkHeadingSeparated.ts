import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A foot's last footprint for `separated`.
 */
export interface IWalkHeadingSeparated {
  /*
   * The ankle, world metres.
   */
  point: IAutoMovieVector3;

  /*
   * Its offset across its facing, metres.
   */
  lateral: number;
}
