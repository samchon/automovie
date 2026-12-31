/** Triangles of a solid in its own axes, metres. */
export interface ISolidFaces {
  /** Three numbers per vertex, in triangle order unless indexed. */
  readonly positions: ArrayLike<number>;

  /** Three vertices per triangle, if present. */
  readonly indices?: ArrayLike<number>;
}
