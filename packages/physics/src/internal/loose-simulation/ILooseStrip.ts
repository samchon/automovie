/** The surface that a line sweeps while it is led through some matter at rest. */
export interface ILooseStrip {
  /**
   * On which side of the surface a place lies: 1, -1, or 0 for on it. The surface goes on without an end
   * in all its directions for that, unless its line is closed.
   */
  readonly sideOf: (place: readonly number[]) => number;

  /** Where the way between two places goes through that surface, or `null` where it does not. */
  readonly cross: (
    from: readonly number[],
    to: readonly number[],
  ) => ILooseStrip.ICrossing | null;

  /** Whether the place of the surface nearest to a place lies within its ends. */
  readonly holds: (place: readonly number[]) => boolean;

  /** Second at which the line is nearest to a place. */
  readonly secondOf: (place: readonly number[]) => number;
}
export namespace ILooseStrip {
  /** A way that goes through the surface. */
  export interface ICrossing {
    /** Share of the way at which it does. */
    readonly share: number;

    /** Whether that is within the ends of the surface. */
    readonly real: boolean;
  }
}
