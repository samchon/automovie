/** Friction for a given push along the normal, along the own directions of its touch. */
export interface IDiskFriction {
  /** The push across the normal. */
  readonly push: readonly [number, number];

  /**
   * Speed that is left against each unit of the push. It is 0 for a touch that sticks.
   */
  readonly slip: number;
}
