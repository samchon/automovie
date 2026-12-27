import type { IInspectionClock } from "./IInspectionClock";
import type { IInspectionCosts } from "./IInspectionCosts";
import type { IInspectionWork } from "./IInspectionWork";

/** Vertices posed per comparison unit. */
const VERTICES_PER_UNIT: number = 256;

/** Fixed deterministic unit cost per work kind (independent of wall clock). */
function workUnits(work: IInspectionWork | undefined): number {
  if (work === undefined) return 1;
  switch (work.kind) {
    case "vertex":
      return Math.max(1, Math.ceil(work.count / VERTICES_PER_UNIT));
    case "placement":
      return Math.max(1, work.count * 8);
    case "camera-rays":
      return Math.max(1, work.count * 4);
    case "camera-planes":
      return Math.max(1, work.count * 2);
    case "camera-surfaces":
      return Math.max(1, work.count * 4);
  }
}

/**
 * Start a deterministic comparison-unit budget for one viewer inspection sample.
 *
 * Never reads a wall clock, so identical inputs and frame sequences check and
 * defer the exact same obligations on every machine and run. While the picture
 * stands still (`still === true`), any prior playback debt is cleared and the
 * first work unit of a frame is always admitted so every check converges to the
 * full capture result after a deterministic number of frames.
 *
 * @param props.budget Comparison units allowed per viewer frame (`> 0`).
 * @param props.still Whether the preceding inspection saw the same film second.
 * @param props.costs Deterministic carryover debt across playback frames.
 */
export function createInspectionBudget(props: {
  readonly budget: number;
  readonly still: boolean;
  readonly costs: IInspectionCosts;
}): IInspectionClock {
  const { budget, still, costs } = props;
  if (still) costs.debt = 0;
  const share: number = budget - costs.debt;
  const skipped: boolean = share <= 0;
  let used: number = 0;
  let admitted: boolean = false;
  return {
    skipped,
    expired: (next?: IInspectionWork): boolean => {
      const cost: number = workUnits(next);
      if (next === undefined) {
        if (used + cost > share) return true;
        used += cost;
        return false;
      }
      const first: boolean = still && !admitted;
      if (!first && used + cost > share) return true;
      admitted = true;
      used += cost;
      return false;
    },
    finish: (): void => {
      if (still) costs.debt = 0;
      else if (skipped) costs.debt = Math.max(0, costs.debt - budget);
      else costs.debt = Math.max(0, used - share);
    },
  };
}
