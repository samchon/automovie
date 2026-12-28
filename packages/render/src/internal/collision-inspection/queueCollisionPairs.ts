import type { IPersistentBroadphasePair } from "./IPersistentBroadphasePair";
import { compareCollisionPairs } from "./compareCollisionPairs";

/** Keep earlier work in place when the tree or the contact clock adds pairs. */
export function queueCollisionPairs(
  waiting: Set<IPersistentBroadphasePair>,
  fresh: IPersistentBroadphasePair[],
): void {
  if (fresh.length > 1) fresh.sort(compareCollisionPairs);
  for (const pair of fresh) waiting.add(pair);
}
