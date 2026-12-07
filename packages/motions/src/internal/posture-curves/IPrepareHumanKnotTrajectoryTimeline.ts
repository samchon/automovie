import type { IPrepareHumanKnotTrajectorySpan as ISpan } from "./IPrepareHumanKnotTrajectorySpan";

/**
 * The intervals of a curve so far, and the second the last one ends at.
 */
export interface IPrepareHumanKnotTrajectoryTimeline {
  spans: readonly ISpan[];
  end: number;
}
