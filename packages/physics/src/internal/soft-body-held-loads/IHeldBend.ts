/**
 * One dihedral bend whose held particles' loads are read.
 */
export interface IHeldBend {
  vertices: readonly number[];
  gradient: (
    values: ArrayLike<number>,
    out?: Float64Array<ArrayBufferLike>,
  ) => ArrayLike<number> | null;
}
