import type { IAutoMovieSceneCollision } from "@automovie/interface";

import { beforeAllowanceEnd } from "./beforeAllowanceEnd";

/**
 * The tightest whole-part named allowance active over a whole closed motion
 * cell, zero when none names the pair, or "split" when a window starts or ends
 * inside it. Joint-scoped windows cannot attribute a capsule cell.
 */
export function cellAllowance(
  allowances: readonly IAutoMovieSceneCollision.IAllowance[],
  [first, second]: readonly [string, string],
  start: number,
  end: number,
): number | "split" {
  let limit: number | null = null;
  for (const entry of allowances) {
    if (
      !(
        (entry.first === first && entry.second === second) ||
        (entry.first === second && entry.second === first)
      ) ||
      entry.firstJoints !== undefined ||
      entry.secondJoints !== undefined
    )
      continue;
    if (!beforeAllowanceEnd(entry, start) || entry.startSeconds > end) continue;
    if (entry.startSeconds > start || !beforeAllowanceEnd(entry, end))
      return "split";
    limit =
      limit === null
        ? entry.maxPenetration
        : Math.min(limit, entry.maxPenetration);
  }
  return limit ?? 0;
}
