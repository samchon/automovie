import type { IFreeFlightInertiaSample } from "./IFreeFlightInertiaSample";

/** The mass of a body in free flight at one second. */
export interface IFreeFlightRow {
  readonly time: number;
  readonly shape: IFreeFlightInertiaSample;
}
