import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One mesh's posed-point queries and inverse skin differential, shared without
 * changing its bones or weights.
 */
export interface ISurfaceVertexAdapter {
  /**
   * Current posed mesh-local position before contact displacement.
   */
  point: (index: number) => IAutoMovieVector3;
  /**
   * Convert a posed mesh-local delta back to the source position attribute.
   */
  displacement: (
    index: number,
    value: IAutoMovieVector3,
  ) => IAutoMovieVector3;
}
