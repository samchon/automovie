import type { IInspectionWork } from "./IInspectionWork";

/** What the inspections of one mount measured of their own time on this machine. */
export interface IInspectionCosts {
  /** Milliseconds of one unit of each kind of work, as last measured. */
  readonly units: Map<
    IInspectionWork["kind"],
    number
  >;

  /** Milliseconds that earlier frames took beyond their share. */
  debt: number;
}
