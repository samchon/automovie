import type { IAutoMovieStagingRelation } from "@automovie/interface";

/** Two frames that stay together, and what is stated about it. */
export interface IAutoMovieMotionJoin extends Pick<
  IAutoMovieStagingRelation,
  "a" | "b" | "hold" | "begin" | "end" | "lead" | "load" | "friction" | "tolerance" | "closes" | "cord" | "except"
> {}
