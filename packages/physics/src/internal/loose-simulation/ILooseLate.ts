/** Old strains that count against the present ones in matter whose stress runs ahead. */
export interface ILooseLate {
  /** Retardation of each matter over the seconds that turn a change into a rate. */
  readonly shares: readonly number[];

  /** Metres by which each piece was longer than without a pull. */
  readonly pieces: Float64Array;

  /** Turn at each curl in the axes of the rest shape at its first piece, three numbers each. */
  readonly curls: Float64Array;
}
