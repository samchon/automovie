/** One wave of the gusts that a mean flow carries along. */
export interface IGustWave {
  /** Greatest change of the speed, over the mean speed. */
  readonly amplitude: number;

  /** Radians per length of the gusts, along the flow. */
  readonly number: number;

  /** Phase at the origin at second 0, radians. */
  readonly phase: number;
}
