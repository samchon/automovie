import type { IAutoMovieNumberSum, IAutoMovieStagingNumber } from "@automovie/interface";

/** State authored quantities and their scales. The staging reader takes their sum, also of those that are drawn or read from a table. */
export function sum(
  ...terms: readonly (number | IAutoMovieNumberSum.ITerm)[]
): IAutoMovieNumberSum;
export function sum(
  ...terms: readonly (IAutoMovieStagingNumber | IAutoMovieNumberSum.ITerm<IAutoMovieStagingNumber>)[]
): IAutoMovieNumberSum<IAutoMovieStagingNumber>;
export function sum(
  ...terms: readonly (IAutoMovieStagingNumber | IAutoMovieNumberSum.ITerm<IAutoMovieStagingNumber>)[]
): IAutoMovieNumberSum<IAutoMovieStagingNumber> {
  return {
    type: "sum",
    terms: terms.map((term) =>
      typeof term === "number" || "type" in term ? { value: term } : term,
    ),
  };
}
