import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingInterval,
  IAutoMovieStagingWindow,
} from "@automovie/interface";

/** The window of a wish: one moment, or an interval. */
export function windowOf(
  when: IAutoMovieInstantReference | IAutoMovieStagingInterval,
): IAutoMovieStagingWindow {
  return when.type === "interval" ? when : { type: "moment", at: when };
}
