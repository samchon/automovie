import type { AutoMovieHumanModel } from "@automovie/human";
import type { IAutoMovieHumanProducts } from "@automovie/interface";

/** Optional colours and contact profile of a polygon drawing. */
export interface IBuildHumanPolygonOptions {
  /** Additional carrier-local surfaces at the same bind. */
  readonly attachments?: readonly IAutoMovieHumanProducts.IPolygonAttachment[];
  /**
   * RGB hex overrides for matching emitted parts; omitted parts retain clay.
   */
  partColors?: Readonly<Record<string, number>>;
  /**
   * The body's contact profile, whose never-colliding segment pairs the
   * drawing declares for the placed-scene collision check
   * (`declareHumanPolygonBody`).
   */
  profile?: AutoMovieHumanModel.IPolygonContactProfile;
}
