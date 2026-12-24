/** How a fluid holds one piece of a cord over a step. */
export interface ILooseWetting {
  /** Number of the law. */
  readonly law: number;

  /** Number of the piece. */
  readonly piece: number;

  /** Share of the piece inside the fluid. */
  readonly share: number;

  /** Speed of the fluid at its middle, metres per second in world axes. */
  readonly stream: readonly [number, number, number];
}
