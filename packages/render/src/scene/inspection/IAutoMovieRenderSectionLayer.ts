/** One surface that a section cuts, in the pose it is drawn in. */
export interface IAutoMovieRenderSectionLayer {
  /** The layer's name in the marks and the legend, distinct within the cut. */
  readonly layer: string;

  /**
   * World XYZ of each vertex in metres. Vertices at one place count as one, so
   * the seams of a texture do not open a contour.
   */
  readonly positions: ArrayLike<number>;

  /** Vertex triples of the faces. */
  readonly indices: ArrayLike<number>;
}
