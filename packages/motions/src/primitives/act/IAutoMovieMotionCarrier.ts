import type { IAutoMovieStagingPath } from "@automovie/interface";

/** The way of what carries a body, such as its own trunk, a vehicle or an animal. */
export interface IAutoMovieMotionCarrier extends Pick<
  IAutoMovieStagingPath,
  "course" | "pace" | "tolerance"
> {}
