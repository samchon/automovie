/** The order in which the blocks of a sparse system are eliminated, and where they stand. */
export interface IElimination {
  /** Unknowns of each node: 3 of a point, 6 of a rigid body, 1 to 6 of a condition. */
  readonly sizes: readonly number[];

  /** Number of the first unknown of each node. */
  readonly starts: readonly number[];

  /** All unknowns together. */
  readonly unknowns: number;

  /** The nodes in the order of their elimination. */
  readonly order: readonly number[];

  /** For each node those that are joined with it and eliminated after it. */
  readonly later: readonly (readonly number[])[];

  /** First number of the block of a row and a column, by `row * nodes + column`. */
  readonly offsets: ReadonlyMap<number, number>;

  /** Numbers of all blocks together. */
  readonly numbers: number;

  /** Multiplications of one solution. */
  readonly work: number;

  /** Flat diagonal block offset for each node (`offsets.get(node * nodes + node)`). */
  readonly diagOffsets?: Int32Array;

  /** Start index into `laterNodes`/`laterSide`/`laterTop` for each node (length `nodes + 1`). */
  readonly laterStarts?: Int32Array;

  /** Flat concatenated `later[node]` node indices. */
  readonly laterNodes?: Int32Array;

  /** Flat `offsets.get(row * nodes + node)` aligned with `laterNodes`. */
  readonly laterSide?: Int32Array;

  /** Flat `offsets.get(node * nodes + column)` aligned with `laterNodes`. */
  readonly laterTop?: Int32Array;

  /** Flat `offsets.get(row * nodes + column)` in elimination `(node, rowIdx, colIdx)` order. */
  readonly schurDest?: Int32Array;

  /** Maximum `size * size` across all nodes, for sizing a reusable elimination scratch buffer. */
  readonly maxBlock?: number;
}
