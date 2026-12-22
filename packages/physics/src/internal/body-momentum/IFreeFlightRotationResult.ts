import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFreeFlightRotationRecord } from "./IFreeFlightRotationRecord";

/** Integrated free-flight rotation trajectory, unwrapped Yeadon angles and chart Jacobian. */
export interface IFreeFlightRotationResult {
  readonly records: readonly IFreeFlightRotationRecord[];

  /** The final turn in the body's own frame for each unit of momentum along each direction. */
  readonly tangent: readonly IAutoMovieVector3[];
  readonly jacobian: readonly (readonly [number, number, number])[];
  readonly pitch: number;
  readonly tilt: number;
  readonly twist: number;
}
