import type { AutoMoviePhysicsSurfaceCrossing } from "@automovie/physics";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import { POSED_CROSSING } from "./POSED_CROSSING";

export interface IPosedSurface extends AutoMovieRenderInspectionGeometry.ISurface {
  readonly [POSED_CROSSING]?: () => AutoMoviePhysicsSurfaceCrossing.ISurface;
}
