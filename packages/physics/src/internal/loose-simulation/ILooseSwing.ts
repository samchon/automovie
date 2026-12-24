/** How a place turns when a node of the system moves that does not carry it as a rigid body. */
export interface ILooseSwing {
  /** Radians about each axis of the world for each unit of the three numbers of the node, row by row. */
  readonly turn: readonly number[];

  /** From the place about which it turns to the place that counts, metres. */
  readonly arm: readonly [number, number, number];
}
