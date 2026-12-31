/** What bounds the mass of a body over a time without a knot of its shape inside. */
export interface IShapeBound {
  /**
   * Greatest size of each Taylor coefficient of the centre of mass in the frame of the root, from the order 0 on: its distance, its
   * speed, half of its acceleration and a sixth of the third rate. No higher order is left.
   */
  readonly centre: readonly [number, number, number, number];

  /** Bounds of all principal inertias about the centre of mass, kilogram square metres. The least one is at least 0. */
  readonly least: number;
  readonly most: number;

  /** Greatest inverse of a principal inertia. Infinity for a body without an inertia about some axis. */
  readonly light: number;

  /** By how much the inverses of two principal inertias differ at most, 0 or next to it for a body that is the same about all axes. */
  readonly tilt: number;

  /** Greatest size of the first two Taylor coefficients of the inertia: its rate, and half of the rate of that. */
  readonly inertia: readonly [number, number];
}
