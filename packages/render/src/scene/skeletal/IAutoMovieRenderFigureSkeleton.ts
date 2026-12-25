import type { IAutoMovieFigureBone } from "@automovie/interface";

import type { IAutoMovieRenderFigureBonePlacement } from "./IAutoMovieRenderFigureBonePlacement";

/** The skeleton of a rigid figure at the bind and under a pose. */
export namespace IAutoMovieRenderFigureSkeleton {
  /** The skeleton that a drawing of the rigid figure reads. */
  export interface IOutput {
    /** Bones at the bind, the achieved posture, in metres, parent before child. */
    bones: IAutoMovieFigureBone[];

    /**
     * Placement of every bone under the pose, in the order of `bones`; no scene
     * transform is applied.
     */
    posed: IAutoMovieRenderFigureBonePlacement[];

    /**
     * The chest wall's compression under the pose, metres along the chest's
     * inward normal, which a drawing shows as the chest's deformation; none when
     * absent.
     */
    compression?: number;
  }
}
