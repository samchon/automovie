import type { IFreeFlightRotationRecord } from "./IFreeFlightRotationRecord";

/** Integrated free-flight rotation trajectory, unwrapped Yeadon angles and chart Jacobian. */
export interface IFreeFlightRotationResult {
  readonly records: readonly IFreeFlightRotationRecord[];
  readonly jacobian: readonly (readonly [number, number, number])[];
  readonly pitch: number;
  readonly tilt: number;
  readonly twist: number;
}
