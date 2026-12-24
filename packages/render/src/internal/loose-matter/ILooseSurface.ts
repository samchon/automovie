/** The drawn surface around the points of a loose part, for one set of cells. */
export interface ILooseSurface {
  /** Number of the point that carries each vertex. */
  readonly points: Uint32Array;

  /** The side of each vertex: 0 the front or the only one, 1 the back of a sheet. */
  readonly sides: Uint8Array;

  /** Three vertex numbers for each triangle. */
  readonly triangles: readonly number[];

  /**
   * Texture coordinates, two for each vertex, of a surface that lies nowhere near the
   * drawn part at rest. Absent, the part has them.
   */
  readonly coordinates?: Float32Array;

  /** Write the place and the normal of each vertex for the places of the points. */
  readonly place: (
    points: Float32Array,
    positions: Float32Array,
    normals: Float32Array,
  ) => void;
}
