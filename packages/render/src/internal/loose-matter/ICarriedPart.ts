import type { IAutoMovieStagedLoose } from "@automovie/interface";

/** What moves one drawn part that lies on loose matter. */
export interface ICarriedPart {
  /** Learn, in the order of time, how a motion cuts, tears and joins the matter. */
  readonly learn: (blocks: readonly IAutoMovieStagedLoose[]) => void;

  /**
   * Put the part where the points carry it.
   *
   * @param points The points in the axes of the object, or `null` for the part at rest.
   * @param cells The cells of the sample, `null` for those of the rig.
   * @returns Whether anything of the matter that carries it is left.
   */
  readonly write: (points: Float32Array | null, cells: Uint32Array | null) => boolean;

  /** Release what was made for it. */
  readonly dispose: () => void;
}
