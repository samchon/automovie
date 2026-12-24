import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IPhotoModel } from "./IPhotoModel";

/**
 * Solve the ridge regression on the chosen columns, one row of weights per
 * output (Hoerl and Kennard 1970).
 *
 * @param penalty Observations of a zero slope added to each standardized
 * column. Any positive value keeps duplicate columns solvable. The intercept is
 * unpenalized.
 */
export function solveWeights(
  model: Pick<IPhotoModel, "gram" | "cross">,
  columns: number[],
  penalty: number,
): number[][] | null {
  const solve = AutoMovieGeometryMath.prepareLinearSystem(
    columns.map((i: number): number[] =>
      columns.map(
        (j: number): number => model.gram[i]![j]! + (i === j ? penalty : 0),
      ),
    ),
  );
  return solve
    ? model.cross.map((axis: number[]): number[] =>
        solve(columns.map((j: number): number => axis[j]!)),
      )
    : null;
}
