/** The equations of all places of a sheet, solved together. */
export interface ISheetFactor {
  /**
   * Take apart how stiff the places are against each other. It has to hold every place against every way.
   *
   * @param blocks Nine numbers for each slot, row by row.
   * @param ties What ties places beside the slots.
   * @param dirty Optional per-node mask (`1` = modified since last `lay`). Clean subtrees of the
   *   elimination tree reuse their exact prior factors when the sparsity pattern is unchanged.
   * @returns How many blocks were multiplied.
   */
  readonly lay: (
    blocks: Float64Array,
    ties: ISheetFactor.ITies,
    dirty?: Uint8Array,
  ) => number;

  /**
   * Turn three newtons for each place into the ways that ask for them.
   *
   * @returns How many blocks were multiplied.
   */
  readonly solve: (values: Float64Array) => number;
}
export namespace ISheetFactor {
  /** Pairs of different places. Those behind the count are not read. */
  export interface ITies {
    count: number;

    /** Both places of each pair. */
    nodes: Int32Array;

    /** Nine numbers for each, row by row, with what a way of the second place asks for at the first. */
    blocks: Float64Array;
  }
}
