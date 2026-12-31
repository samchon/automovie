import type { IAutoMovieVector3 } from "@automovie/interface";

/** What every prism of one count of sides shares, apart from its size and place. */
export interface IRoundForm {
  /** Cosine and sine at each edge of the prism, two per side. */
  readonly edges: Float64Array;

  /** Unit normals of the faces, the sides first and then the two ends. */
  readonly normals: readonly IAutoMovieVector3[];

  /** Corner indices of each face, counter-clockwise seen from outside. */
  readonly loops: readonly (readonly number[])[];
}
