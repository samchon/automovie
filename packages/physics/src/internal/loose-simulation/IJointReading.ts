/** How a joint stands between two frames. Ways and turns are in the axes of the joint. */
export interface IJointReading {
  /** Value of each coordinate, radians or metres. */
  readonly values: readonly number[];

  /**
   * For each coordinate how much of it is in a movement of the child: three numbers for a
   * way of its origin in metres, then three for a turn in radians.
   */
  readonly shares: readonly (readonly number[])[];

  /**
   * The movements that the joint does not let through, six numbers each as above. Each has
   * the length 1 when a turn counts by the lever of the joint.
   */
  readonly closed: readonly (readonly number[])[];

  /** By how much each of them is missed, metres. */
  readonly misses: readonly number[];
}
