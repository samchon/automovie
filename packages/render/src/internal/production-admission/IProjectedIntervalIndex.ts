import type { IProjectedMotionInterval } from "./IProjectedMotionInterval";

/** Indexed projected intervals for O(log N + K) point, frame and window queries. */
export interface IProjectedIntervalIndex {
  readonly bySecond: IProjectedIntervalIndex.INode | null;
  readonly byFrame: IProjectedIntervalIndex.INode | null;
}

export namespace IProjectedIntervalIndex {
  /** Centered interval tree node over projected intervals. */
  export interface INode {
    readonly center: number;
    readonly minStart: number;
    readonly maxEnd: number;
    readonly byStart: readonly IProjectedMotionInterval[];
    readonly byEnd: readonly IProjectedMotionInterval[];
    readonly left: INode | null;
    readonly right: INode | null;
  }
}
