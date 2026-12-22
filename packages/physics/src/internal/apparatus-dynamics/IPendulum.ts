/** The free swing that follows one state of a hanging body. */
export interface IPendulum {
  /** The greatest angle from straight below, radians, or null when the body goes over the top. */
  readonly amplitude: number | null;

  /** Seconds until the same angle returns in the same sense. */
  readonly period: number;

  /**
   * Seconds from the given state to a pass straight below the axis.
   *
   * @param pass The pass after the given state, 1 for the first.
   */
  bottom(pass: number): number;

  /**
   * The state at a time in seconds after the given state. The angle keeps
   * counting when the body goes over the top.
   */
  at(second: number): { angle: number; rate: number };
}
