import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IPhotoModel } from "./IPhotoModel";

export function solveWeights(
  model: Pick<IPhotoModel, "gram" | "cross">,
  columns: number[],
): number[][] | null {
  // Hoerl & Kennard (1970), Ridge Regression. With standardized columns,
  // alpha = 1 keeps duplicate levels solvable. The intercept is unpenalized.
  const solve = AutoMovieGeometryMath.prepareLinearSystem(
    columns.map((i: number): number[] =>
      columns.map((j: number): number => model.gram[i][j] + (i === j ? 1 : 0)),
    ),
  );
  return solve
    ? model.cross.map((axis) => solve(columns.map((j) => axis[j])))
    : null;
}
