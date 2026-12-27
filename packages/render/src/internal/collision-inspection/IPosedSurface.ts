import type { AutoMoviePhysicsSurfaceCrossing } from "@automovie/physics";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { IHierarchy } from "./IHierarchy";
import { POSED_CROSSING } from "./POSED_CROSSING";
import { POSED_TRIANGLES } from "./POSED_TRIANGLES";

export interface IPosedSurface extends AutoMovieRenderInspectionGeometry.ISurface {
  readonly [POSED_TRIANGLES]?: () => IHierarchy;
  readonly [POSED_CROSSING]?: () => AutoMoviePhysicsSurfaceCrossing.ISurface;
}
