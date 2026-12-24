/** The conditions of a sheet in a small step, as they were solved. */
export interface ILooseStrain {
  /** What each triangle gave for its stretch along the first thread, across it and its shear, newton metres. */
  readonly cells: Float64Array;

  /** The same for each edge of each thread. */
  readonly threads: readonly Float64Array[];
}
