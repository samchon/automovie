import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentSolver,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGarmentObstacle } from "./IGarmentObstacle";
import { wearGarment } from "./wearGarment";

/** Pass each solve's places and findings to the next stage of the fitting. */
export function fitGarment(
  cut: IAutoMovieGarmentCut,
  support: IAutoMovieGarmentSolver.IWearSupport,
  left: IAutoMovieVector3,
  under: readonly IGarmentObstacle[] = [],
): ReturnType<IAutoMovieGarmentSolver["wear"]> {
  const prepared: ReturnType<typeof wearGarment> = wearGarment(
    cut,
    support,
    left,
    under,
  );
  if (!prepared.success) return prepared;
  const { draw, hang, finish } = prepared.value;
  return finish(hang(draw()));
}
