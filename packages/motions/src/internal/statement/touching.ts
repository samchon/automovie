import type {
  IAutoMovieBodySet,
  IAutoMovieStagingPredicateWithin,
} from "@automovie/interface";

/** The surfaces of two groups touch. */
export function touching(
  a: IAutoMovieBodySet,
  b: IAutoMovieBodySet,
): IAutoMovieStagingPredicateWithin {
  return {
    type: "within",
    measure: { type: "clearance", a, b },
    within: { most: 0 },
  };
}
