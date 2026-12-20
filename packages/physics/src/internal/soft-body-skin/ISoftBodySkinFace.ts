/** One lattice face in winding order and the normals it contributes to. */
export interface ISoftBodySkinFace {
  order: number;
  corners: readonly [number, number, number];
  normalPlaces: number[];
}
