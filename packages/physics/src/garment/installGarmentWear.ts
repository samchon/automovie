import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentSolver,
} from "@automovie/interface";

import type { bearGarments } from "../internal/dressing/bearGarments";
import { registerGarmentWear } from "../internal/dressing/registerGarmentWear";

/**
 * Keep the bearing skin of each wearer and each worn garment by what it depends on.
 *
 * A garment knows only its own cut, its support and the layers beneath it, so an edit of one
 * layer leaves those inside it as they are worn.
 *
 * @returns For a request, the reduction of a wearer and the solver, both read through what is kept.
 */
export function installGarmentWear(
  registry: IAutoMovieCompilerRegistry,
  solver: IAutoMovieGarmentSolver,
): (context: IAutoMovieCompilerQueryContext) => {
  readonly bear: typeof bearGarments;
  readonly solver: IAutoMovieGarmentSolver;
} {
  return registerGarmentWear(registry, solver);
}
