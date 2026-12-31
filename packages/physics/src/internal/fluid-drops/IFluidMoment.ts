import type { IAutoMovieFluidState } from "@automovie/interface";

/** What the drops of a domain take from one solved step of it. */
export interface IFluidMoment extends Pick<
  IAutoMovieFluidState,
  "domain" | "step" | "time"
> {
  /**
   * Metres of fluid in each cell, read only while the drops are sampled. It may be empty
   * where the depths at the births are supplied apart.
   */
  readonly depth: ArrayLike<number>;
}
