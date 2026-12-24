/**
 * How far points of sheets and volumes were from solids when that was read last, by the number of the point times the
 * count of all solids plus that of the solid. The lists are written while the steps go on.
 */
export interface ILooseRoom {
  /** Metres between the matter of the point and the solid at least, or negative infinity where nothing is known. */
  readonly gaps: Float64Array;

  /** Where the point was then in the axes of the solid, three numbers each. */
  readonly spots: Float64Array;
}
