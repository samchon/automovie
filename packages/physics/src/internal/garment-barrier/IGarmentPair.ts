/** One active point-triangle or edge-edge pair at the current pose. */
export interface IGarmentPair {
  /** Point and triangle corners, or both edges' end points. */
  readonly vertices: readonly [number, number, number, number];
  readonly edges: boolean;
  /** Closest feature, numbered as in the source's distance types. */
  readonly type: number;
  /** Distance in metres the pair may not reach. */
  readonly offset: number;
  /** Squared cross product below which nearly parallel edges fade, or zero. */
  readonly parallel: number;
}
