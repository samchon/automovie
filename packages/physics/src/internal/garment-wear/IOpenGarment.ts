import type { IAutoMovieGarmentTopology } from "@automovie/interface";

/** A garment before its seams close, each piece with vertices of its own. */
export interface IOpenGarment {
  /** The same triangles, with one particle per draw vertex and no seam or rim. */
  readonly topology: IAutoMovieGarmentTopology;

  /** Mass per draw vertex up to a common factor, for joining the copies. */
  readonly weights: ArrayLike<number>;

  /** Draw vertices per sewn particle. */
  readonly copies: readonly (readonly number[])[];

  /** Pairs of copies that the seams draw together. */
  readonly stitches: readonly (readonly [number, number])[];
}
