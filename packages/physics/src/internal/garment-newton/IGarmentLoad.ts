/** The push that keeps one pair of a cloth's contacts apart. */
export interface IGarmentLoad {
  /** Whether two edges meet, or else a point and a triangle. */
  readonly edges: boolean;
  /** The pair's four vertices. */
  readonly vertices: readonly [number, number, number, number];
  /** Gradient of the pair's distance at each vertex. */
  readonly slope: Float64Array;
  /** Force along the slope times the squared interval. */
  readonly multiplier: number;
}
