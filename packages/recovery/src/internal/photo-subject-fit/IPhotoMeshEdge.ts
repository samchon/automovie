/** One edge of a triangle mesh, by the numbers of its vertices. */
export interface IPhotoMeshEdge {
  readonly from: number;
  readonly to: number;

  /** The triangles at the edge. */
  readonly faces: readonly number[];
}
