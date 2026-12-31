/** The body at a solid. */
export interface IFlightTouch {
  /** Second. */
  readonly second: number;

  /** Number of the solid. */
  readonly solid: number;

  /** Metres between both, negative for a depth. */
  readonly gap: number;

  /** Directed endpoints of the static reading, when supplied by clearance. */
  readonly lower?: number;
  readonly upper?: number;

  /** An exact projection makes either endpoint decisive at a binary64 limit. */
  readonly projected?: boolean;

  /** Nearest point of the body, metres in the world. */
  readonly point: readonly [number, number, number];

  /** Unit direction from the solid to the body. */
  readonly normal: readonly [number, number, number];
}
