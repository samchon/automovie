import type { IAutoMovieInstantReference, IAutoMovieStagingInstant } from "@automovie/interface";

/** A moment that comes with the latest of several others. */
export function comesLast(id: string, others: readonly IAutoMovieInstantReference[]): Omit<IAutoMovieStagingInstant, "location"> {
  return { type: "instant", id, bounds: others.map((after: IAutoMovieInstantReference) => ({ after, least: 0, prefers: 0 })) };
}
