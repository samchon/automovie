/** One wave with what bounds how it changes, each rounded up. */
export interface IWaveMode {
  /** Metres of its height. */
  readonly amplitude: number;

  /** Radians per horizontal metre. */
  readonly number: number;

  /** Radians per second. */
  readonly omega: number;

  /** Metres by which it moves the water sideways, 0 for none. */
  readonly shift: number;
}
