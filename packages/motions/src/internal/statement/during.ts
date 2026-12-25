import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingInterval,
} from "@automovie/interface";

/** From one moment to another, or to the end of the staging. */
export function during(
  from: IAutoMovieInstantReference,
  to: IAutoMovieInstantReference | null,
): IAutoMovieStagingInterval {
  return { type: "interval", from, to };
}
