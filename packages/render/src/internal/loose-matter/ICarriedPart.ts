import type { IAutoMovieStagedLoose } from "@automovie/interface";

/** What moves one drawn part that lies on loose matter. */
export interface ICarriedPart {
  /**
   * Prepare the attachment. Its writer takes the points, the cells and the normals of the
   * matter at the points, and returns whether any material still carries the part.
   */
  readonly learn: (blocks: readonly IAutoMovieStagedLoose[]) => (
    points: Float32Array | null,
    cells: Uint32Array | null,
    across?: Float32Array,
  ) => boolean;

  /** Release what was made for it. */
  readonly dispose: () => void;
}
