/** Two parts that lie in each other as built, deeper than their assembly states. */
export interface IAssemblyOverlap {
  /** Uuid of the one part. */
  readonly first: string;

  /** Uuid of the other part. */
  readonly second: string;

  /** Metres that a point of one was found to lie in the other. Another may lie deeper. */
  readonly depth: number;
}
