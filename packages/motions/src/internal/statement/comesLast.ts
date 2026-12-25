import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingInstant,
} from "@automovie/interface";

/**
 * A moment that comes with the latest of several others.
 *
 * It states no wish. A wanted distance to each of them would draw those that differ
 * toward each other. Without one a moment comes as early as its bounds allow, which is here
 * with the latest.
 */
export function comesLast(
  id: string,
  others: readonly IAutoMovieInstantReference[],
): Omit<IAutoMovieStagingInstant, "location"> {
  return {
    type: "instant",
    id,
    bounds: others.map((after: IAutoMovieInstantReference) => ({
      after,
      least: 0,
    })),
  };
}
