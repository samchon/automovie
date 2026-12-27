import type {
  IAutoMovieModel,
  IAutoMovieRealizeBicubicAtlas64,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";

import type {
  IAutoMovieRecoveryAtlasRealization,
} from "./IAutoMovieRecoveryAtlasRealization";

/**
 * Coefficient-recipe and independently generated model views of one atlas
 * authority.
 */

export interface IAutoMovieRecoveryAtlasCompilation {
  /** Model retaining the caller-supplied bicubic coefficient recipe. */
  recipeModel: IAutoMovieModel;

  /** Model using newly generated triangles and normals. */
  compiledModel: IAutoMovieSuppliedModel.IGeometry;

  /**
   * Processing and approximation qualifications, independent of source
   * fidelity.
   */
  realization: IAutoMovieRecoveryAtlasRealization;

  /** Generated triangle ownership and local chart intervals. */
  primitiveRanges: IAutoMovieRealizeBicubicAtlas64.IPrimitiveRange[];
}
