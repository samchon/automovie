import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IAutoMovieRenderViewerSubjectLens } from "../viewer/IAutoMovieRenderViewerSubjectLens";

/**
 * Inspection eye and target in world metres, with perspective lens and positive
 * ordered clip distances. Pose application currently requires an unparented
 * camera or an identity parent transform.
 */
export interface IAutoMovieRenderViewerSubjectPose {
  /** World position of the eye, in metres. */
  position: IAutoMovieVector3;

  /** World point the eye looks at, in metres. */
  target: IAutoMovieVector3;

  /**
   * Picture-up in the world. Absent takes `+Y`, or the world axis nearest the
   * picture plane when the eye looks straight up or down.
   */
  up?: IAutoMovieVector3;

  /** Lens this pose was resolved for. */
  lens: IAutoMovieRenderViewerSubjectLens;

  /** Near clip distance, in metres. */
  near: number;

  /** Far clip distance, in metres. */
  far: number;
}
