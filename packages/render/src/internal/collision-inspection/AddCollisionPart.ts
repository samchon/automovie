import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";

/**
 * Receives one part, its optional lazy surface and why geometry is missing.
 */
export type AddCollisionPart = (
  part: IAutoMovieSceneCollision.IPart,
  surface?: AutoMovieRenderInspectionGeometry.IPartSurface,
  reason?: string,
) => void;
