import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";

/**
 * The near-surface limit a frame takes when the source authors none.
 *
 * A frame dominated by a near surface is a composition defect the source may
 * intend, like a cut by the frame edge, so the unauthored check warns and never
 * blocks delivery. 1 m keeps a close-up or over-the-shoulder subject out of the
 * count, since subjects are excluded, while a wall within arm's reach of the
 * lens counts; half the frame is the share at which one surface owns the
 * picture.
 */
export const DEFAULT_NEAR_SURFACE: AutoMovieRenderInspectionCamera.INearSurfaceLimit =
  { distance: 1, maxCoverage: 0.5 };
