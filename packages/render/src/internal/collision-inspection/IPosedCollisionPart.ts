import type { IAutoMovieSubjectBox } from "@automovie/interface";

import type { ICollisionPartSurface } from "./ICollisionPartSurface";

/** A part whose vertices move within its own frame, as it stands now. */
export interface IPosedCollisionPart {
  /** World box that holds every drawn vertex. */
  readonly bounds: IAutoMovieSubjectBox;

  /** The drawn surface. */
  readonly surface: ICollisionPartSurface;
}
