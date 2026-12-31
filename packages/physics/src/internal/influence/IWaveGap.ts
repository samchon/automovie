/** The surface of a fluid near a place over a time, beside what the frame does that carries it. */
export interface IWaveGap {
  /** Its plane near the place at the begin, in the state that is read. That frame itself for a surface without waves. */
  readonly plane: Float64Array;

  /** How far it differs between both states at the same second. */
  readonly change: IWaveGap.IShift;

  /** How far that of the state that is read leaves what it is at the begin. */
  readonly strays: IWaveGap.IShift;

  /** Greatest speed at which the waves move the water, metres per second. */
  readonly fastest: number;
}
export namespace IWaveGap {
  /** Differences of the surface near two places. All are 0 without waves. */
  export interface IShift {
    /** Metres along the upward axis of the frame that carries it. */
    readonly height: number;

    /** Length of the difference between both normals in that frame. */
    readonly lean: number;

    /** Difference of the speeds at which the waves move the water, in world axes, metres per second. */
    readonly flow: number;
  }
}
