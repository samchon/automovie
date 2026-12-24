/** How a coordinate of a released body is driven toward its played motion, in radians or metres. */
export interface IJointDrive {
  /** Value that the played motion has at the end of the step. */
  readonly wanted: number;

  /** Its change per second there. */
  readonly rate: number;

  /**
   * Newton metres or newtons with which it can pull toward greater values, read once when the body
   * is released. Infinite without a stated strength.
   */
  readonly raising: number;

  /** The same toward smaller values. */
  readonly lowering: number;

  /** How it yields around the motion, or `null` where it follows as closely as its strength allows. */
  readonly yields: IJointDrive.IYield | null;
}
export namespace IJointDrive {
  /** A spring with a damping about the played motion. */
  export interface IYield {
    /** Newton metres for each radian, or newtons for each metre. */
    readonly stiffness: number;

    /** The same for each second. */
    readonly damping: number;
  }
}
