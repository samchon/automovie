import type { IAutoMovieGarmentSolver } from "@automovie/interface";

import { prepareGarmentGap } from "../internal/garment-contact/prepareGarmentGap";
import { prepareGarmentClearance } from "../internal/garment-wear/prepareGarmentClearance";
import { wearGarment } from "../internal/garment-wear/wearGarment";

/** Sewn shell equilibrium and contact admission for the dressing family. */
export const AutoMoviePhysicsGarment: IAutoMovieGarmentSolver = {
  wear: wearGarment,
  prepareClearance: prepareGarmentClearance,
  prepareGap: prepareGarmentGap,
};
