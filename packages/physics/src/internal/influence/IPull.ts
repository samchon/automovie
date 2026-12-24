/** How a link is pulled to a place by a pull that falls with the squared distance. */
export interface IPull {
  /** Whether its solids bound a volume. Without one it is pulled as a point at its centre of mass. */
  readonly solid: boolean;

  /**
   * Read the mean of `d / |d|³` over the link, with the way `d` from a place to each part of it, one over
   * square metres. The place is stated in the axes of the link. The pull is this times the strength of
   * the field, against its direction.
   *
   * `whole` tells whether it is that on a point at the centre of mass. Otherwise it is the pull on the
   * shape, whose line runs through the place itself.
   */
  readonly read: (
    x: number,
    y: number,
    z: number,
  ) => { readonly mean: readonly [number, number, number]; readonly whole: boolean };
}
