/** A closest feature in the pair's relative coordinates `u`, `w`, `v`. */
export interface IGarmentPairShape {
  /** Vertices whose motion changes the distance. */
  readonly vertices: readonly number[];
  /** The separation from a point to a point or to an edge's start, or null between a point and a plane or two lines. */
  readonly separation: readonly [number, number, number] | null;
  /** The edge carrying the closest point, or null for a point. */
  readonly edge: readonly [number, number, number] | null;
}
