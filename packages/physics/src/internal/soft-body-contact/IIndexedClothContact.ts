/** Admitted indexed features and contact material of one cloth. */
export interface IIndexedClothContact {
  count: number;
  triangles: readonly [number, number, number][];
  edges: readonly [number, number][];
  thickness: number;
  friction: number;
}
