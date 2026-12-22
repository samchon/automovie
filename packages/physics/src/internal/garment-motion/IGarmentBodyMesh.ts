import type { IAutoMovieVector3 } from "@automovie/interface";

/** A convex shape's surface in the frame that carries it. */
export interface IGarmentBodyMesh {
  readonly points: readonly IAutoMovieVector3[];
  /** Counterclockwise corner triples seen from outside. */
  readonly indices: readonly number[];
}
