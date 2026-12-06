import type { IInspectionTrailSegmentMotion } from "./IInspectionTrailSegmentMotion";

/**
 * One continuous trail segment: its sample times, flat positions and source
 * motion.
 */
export interface IInspectionTrailSegment {
  times: number[];
  positions: number[];
  motion?: IInspectionTrailSegmentMotion;
}
