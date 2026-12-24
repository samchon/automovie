import type { IAutoMovieGarmentSolver } from "@automovie/interface";

import { prepareGarmentClearance } from "../internal/garment-wear/prepareGarmentClearance";
import { prepareGarmentGap } from "../internal/garment-wear/prepareGarmentGap";
import { wearGarment } from "../internal/garment-wear/wearGarment";

/** Sewn shell equilibrium and contact admission for the dressing family. */
export const AutoMoviePhysicsGarment: IAutoMovieGarmentSolver = {
  wear: wearGarment,
  prepareClearance: prepareGarmentClearance,
  prepareGap: prepareGarmentGap,
};
