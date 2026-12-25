import type { IAutoMovieGarmentSolver } from "@automovie/interface";

import { prepareGarmentCarrying } from "../internal/garment-carry/prepareGarmentCarrying";
import { prepareGarmentClearance } from "../internal/garment-wear/prepareGarmentClearance";
import { prepareGarmentGap } from "../internal/garment-wear/prepareGarmentGap";
import { wearGarment } from "../internal/garment-wear/wearGarment";

/** Sewn shell equilibrium, contact admission and the garment in a pose for the dressing family. */
export const AutoMoviePhysicsGarment: IAutoMovieGarmentSolver = {
  wear: wearGarment,
  prepareClearance: prepareGarmentClearance,
  prepareGap: prepareGarmentGap,
  prepareCarrying: prepareGarmentCarrying,
};
