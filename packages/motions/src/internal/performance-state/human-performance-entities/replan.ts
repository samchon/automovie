import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
} from "@automovie/interface";

import { pending } from "./pending";
import { plan } from "./plan";
import type { ITracks } from "./track/ITracks";

/**
 * Re-plan only the dirty `ahead` entities on their cue tracks while reusing
 * the already-planned readers of every clean `ahead` entity.
 */
export function replan(
  prior: readonly IAutoMovieMotionHumanPerformanceState.IPlannedEntity[],
  entities: readonly IAutoMovieMotionHumanPerformance.IEntity[],
  led: readonly boolean[],
  ahead: readonly number[],
  dirty: ReadonlySet<number>,
  tracks: ITracks,
): IAutoMovieMotionHumanPerformanceState.IPlannedEntity[] {
  const next: IAutoMovieMotionHumanPerformanceState.IPlannedEntity[] = pending(
    entities,
    led,
  );
  const dirtyOrder: number[] = [];
  for (const index of ahead) {
    if (dirty.has(index)) dirtyOrder.push(index);
    else {
      next[index]!.reader = prior[index]!.reader;
      next[index]!.plan = prior[index]!.plan;
    }
  }
  if (dirtyOrder.length !== 0) plan(next, dirtyOrder, tracks, []);
  return next;
}
