/** The body at a solid. */
export interface IFlightTouch {
  /** Second. */
  readonly second: number;

  /** Number of the solid. */
  readonly solid: number;

  /** Metres between both, negative for a depth. */
  readonly gap: number;

  /** Nearest point of the body, metres in the world. */
  readonly point: readonly [number, number, number];

  /** Unit direction from the solid to the body. */
  readonly normal: readonly [number, number, number];
}
