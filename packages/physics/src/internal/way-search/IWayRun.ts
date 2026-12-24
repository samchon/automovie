import type { IWayMiss } from "./IWayMiss";

/** The seconds around the deepest miss over which its pair is too near without a break. */
export interface IWayRun {
  readonly deepest: IWayMiss;
  /** Place of the last second before them in the list of the search. */
  readonly from: number;
  /** Place of the first second behind them. */
  readonly to: number;
}
