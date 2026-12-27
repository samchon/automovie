import type { IAutoMovieGarmentSolver } from "@automovie/interface";

import { prepareGarmentCarrying } from "../internal/garment-carry/prepareGarmentCarrying";
import { fitGarment } from "../internal/garment-wear/fitGarment";
import { prepareGarmentClearance } from "../internal/garment-wear/prepareGarmentClearance";
import { prepareGarmentGap } from "../internal/garment-wear/prepareGarmentGap";

/** Sewn shell equilibrium, contact admission and the garment in a pose for the dressing family. */
export const AutoMoviePhysicsGarment: IAutoMovieGarmentSolver = {
  wear: fitGarment,
  prepareClearance: prepareGarmentClearance,
  prepareGap: prepareGarmentGap,
  prepareCarrying: prepareGarmentCarrying,
};
