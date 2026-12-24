import type { IAutoMovieResolvedBone } from "@automovie/interface";

import type { IAutoMovieRenderShapeMorphDelta } from "../../scene/skeletal/IAutoMovieRenderShapeMorphDelta";

/**
 * Rest-shape patch forwarded from `prepareApplyShape` to a bound contact or
 * strain projector (#5154).
 *
 * Each omitted channel keeps the instance's current value. A `positions` patch
 * always accompanies the resolved `normals` written onto the instance's pieces,
 * so the projector's write bases and rest-surface queries stay synchronized.
 */
export interface IContactShapePatch {
  /** New rest vertex positions in source mesh vertex order. */
  readonly positions?: ArrayLike<number>;

  /** New rest vertex normals in source mesh vertex order, or null if absent. */
  readonly normals?: ArrayLike<number> | null;

  /** Transported morph target deltas for this part. */
  readonly morphDeltas?: readonly IAutoMovieRenderShapeMorphDelta[];

  /** Where every link rests now, in the frame of the model. */
  readonly rest?: readonly IAutoMovieResolvedBone[];
}
