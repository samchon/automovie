import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One convex edge with its inward tangent normal.
 */
export interface IGlideSlopeEdge {
  /**
   * A fixed point on the edge in world metres.
   */
  point: IAutoMovieVector3;
  /**
   * The edge's inward tangent direction.
   */
  normal: IAutoMovieVector3;
  /**
   * The normal's component along the slope's right.
   */
  across: number;
  /**
   * The normal's component along the slope's heading.
   */
  along: number;
}
