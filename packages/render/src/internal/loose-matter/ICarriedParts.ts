import type { IAutoMovieStagedLoose } from "@automovie/interface";

/** What moves the parts of a model that lie on one loose part. */
export interface ICarriedParts {
  /**
   * Prepare the attachments. Write null cells for the rig and undefined for an unknown
   * origin, with the normals of the matter at the points where they are known.
   */
  readonly learn: (blocks: readonly IAutoMovieStagedLoose[]) => (
    points: Float32Array | null,
    cells: Uint32Array | null | undefined,
    across?: Float32Array,
  ) => void;
}
