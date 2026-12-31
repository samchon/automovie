import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { prepareClearanceSelections } from "./prepareClearanceSelections";

/** Prepare one collection without retaining its solids for another request. */
export function prepareClearance(
  props: AutoMoviePhysicsClearancePreparing.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsClearancePreparing.IPrepared, AutoMoviePhysicsClearancePreparing.IPrepared> {
  return prepareClearanceSelections(false)(props);
}
