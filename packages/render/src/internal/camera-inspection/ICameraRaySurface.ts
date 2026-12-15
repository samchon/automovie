import type { IAutoMovieMeshRayQueryOptions } from "@automovie/interface";

import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";

/** A posed mesh and its scene order for equal-depth camera witnesses. */
export interface ICameraRaySurface extends IInspectionSurface {
  ordinal: number;
  options: IAutoMovieMeshRayQueryOptions;
}
