import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingInstant,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

/** A moment exactly so many seconds after another one. */
export function after(
  id: string,
  reference: IAutoMovieInstantReference,
  seconds: IAutoMovieStagingNumber,
): Omit<IAutoMovieStagingInstant, "location"> {
  return {
    type: "instant",
    id,
    bounds: [{ after: reference, least: seconds, most: seconds }],
  };
}
