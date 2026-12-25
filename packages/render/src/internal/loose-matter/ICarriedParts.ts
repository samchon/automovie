import type { IAutoMovieStagedLoose } from "@automovie/interface";

/** What moves the parts of a model that lie on one loose part. */
export interface ICarriedParts {
  /** Learn, in the order of time, how a motion cuts, tears and joins the matter. */
  readonly learn: (blocks: readonly IAutoMovieStagedLoose[]) => void;

  /**
   * Put the parts where the points carry them.
   *
   * @param points The points in the axes of the object, or `null` where none is drawn, so
   *   that the parts stand as at rest.
   * @param cells The cells of the sample, `null` for those of the rig.
   */
  readonly write: (points: Float32Array | null, cells: Uint32Array | null) => void;
}