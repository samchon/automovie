import type { IAutoMovieMeshRayQueryOptions } from "@automovie/interface";

import type { IInspectionRayMaterial } from "./IInspectionRayMaterial";
import type { IInspectionSurface } from "./IInspectionSurface";

/** Owned geometry and draw state without a reference to the scene graph. */
export interface IInspectionRaySurface extends Pick<
  IInspectionSurface,
  "path" | "node" | "vertices" | "positions" | "caster"
> {
  materials: IInspectionRayMaterial[];
  options: IAutoMovieMeshRayQueryOptions;
}
