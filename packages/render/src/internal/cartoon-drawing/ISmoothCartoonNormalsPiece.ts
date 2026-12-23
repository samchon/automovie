/** One piece of a surface whose normals are averaged together. */
export interface ISmoothCartoonNormalsPiece {
  /** Corners, three numbers each, metres. */
  readonly positions: ArrayLike<number>;

  /** Unit normals of the corners. */
  readonly normals: ArrayLike<number>;

  /** Triangles, or null when every three corners make one. */
  readonly indices: ArrayLike<number> | null;
}
