/** The turns of a path, as indices of its points in increasing order. */
export interface IRecoveryPathCorners {
  /** Points where the path turns by at least the requested angle. */
  corners: number[];

  /** Points without a turn, because an adjacent step has no usable length. */
  unresolved: number[];
}
