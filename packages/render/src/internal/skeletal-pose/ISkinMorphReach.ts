/** How far the live morph targets of a skin carry its vertices, and through how many sums. */
export interface ISkinMorphReach {
  /** Morph targets with a weight. */
  readonly count: number;

  /** Greatest sum of the lengths that the shader adds up for one vertex, metres. */
  readonly terms: number;

  /** Greatest way of a vertex from its place without the targets, metres. */
  readonly way: number;
}
