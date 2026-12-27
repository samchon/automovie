import type { IAutoMovieNumberSum } from "@automovie/interface";

/** State authored quantities and their scales. The staging reader takes their sum. */
export function sum(
  ...terms: readonly (number | IAutoMovieNumberSum.ITerm)[]
): IAutoMovieNumberSum {
  return {
    type: "sum",
    terms: terms.map((term) =>
      typeof term === "number" ? { value: term } : term,
    ),
  };
}
