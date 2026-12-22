import { AutoMovieGeometryUnitStepOperations as Unit } from "@automovie/geometry";

import type { ILegProfile } from "./ILegProfile";

/** Legs that arrive bent and extend once along the least-jerk step. */
export const LEG_EXTENSION: ILegProfile = {
  value: (share) => 1 - Unit.smootherstep(share),
  rate: (share) => -Unit.smootherstepRate(share),
  acceleration: (share) => -Unit.smootherstepAcceleration(share),
};
