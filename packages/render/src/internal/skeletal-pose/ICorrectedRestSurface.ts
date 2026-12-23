/**
 * The rest surface a skin's corrective network leaves at one pose, in source
 * mesh vertex order. Every buffer is reused across poses.
 */
export interface ICorrectedRestSurface {
  /** Vertices whose position or normal the network can change, increasing. */
  readonly vertices: Int32Array;

  /** Rest positions plus the pose's displacements, xyz per source vertex. */
  readonly positions: Float64Array;

  /**
   * Unit normals, xyz per source vertex, that the joints turn into those of the
   * posed surface.
   */
  readonly normals: Float64Array;

  /** Copy a new rest shape under the displacements. */
  reset(positions: ArrayLike<number>, normals: ArrayLike<number>): void;

  /**
   * Add one pose's displacements to the rest shape, or none to restore it.
   *
   * @param offsets xyz per source vertex, zero where the network moves nothing.
   * @param shade Writes the normals of `vertices` under the displacements. It is
   *   not called without them.
   */
  move(
    offsets: Float64Array | null,
    shade: (normals: Float64Array) => void,
  ): void;
}
