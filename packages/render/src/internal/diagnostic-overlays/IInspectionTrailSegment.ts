import type { IInspectionTrailRead } from "./IInspectionTrailRead";

/**
 * One continuous trail segment: its sample times, flat positions and, when the
 * sampler reads more than origins, one reading per time.
 */
export interface IInspectionTrailSegment {
  times: number[];
  positions: number[];
  reads: IInspectionTrailRead[];
}
