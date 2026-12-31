import type { IWayMiss } from "./IWayMiss";

/** Departures that were already read at one second, with every pair that they miss there. */
export interface IWaySide {
  /** Place of the second in the list of the search. */
  readonly at: number;
  /** How far each freedom leaves its way there, radians or metres. */
  readonly departures: Float64Array;
  /** What is missed there, in the order of the pairs. */
  readonly misses: readonly IWayMiss[];
}
