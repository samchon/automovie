import type {
  IAutoMovieStagingCoursePoints,
  IAutoMovieStagingPace,
} from "@automovie/interface";

/** A way through places, for an act whose way itself is seen or needed. */
export interface IAutoMovieMotionWay extends Pick<
  IAutoMovieStagingCoursePoints,
  "points" | "attitude" | "round"
> {
  /** How time runs along it. */
  readonly pace: IAutoMovieStagingPace;
}
