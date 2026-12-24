/** A side of a cut surface that reaches beyond the other surface. */
export interface ICutSide {
  /** Metres from the other surface to the side's farthest vertex. */
  readonly depth: number;

  /** That vertex. */
  readonly vertex: number;

  /** The first corner of the other surface's triangle nearest to it. */
  readonly nearest: number;
}
