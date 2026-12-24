/** What of a rigid body resists a change of its speeds, at one state. */
export interface IRigidMomentum {
  /** What {@link MOMENTA} names. */
  readonly values: Float64Array;

  /** xx, yy, zz, yz, zx, xy of its inertia about its centre of mass, in the axes of the world. */
  readonly inertia: Float64Array;

  /** Place of its root less that of its centre of mass, metres. */
  readonly arm: readonly [number, number, number];
}
