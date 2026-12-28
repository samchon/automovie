import type { IAutoMovieSceneCollision } from "@automovie/interface";

import { samePlainValue } from "../scene-assembly/samePlainValue";
import type { IContactScope } from "./IContactScope";
import type { IPersistentCollisionWorld } from "./IPersistentCollisionWorld";
import { beforeAllowanceEnd } from "./beforeAllowanceEnd";
import { collisionPairKey } from "./collisionPairKey";

/** Find pairs whose effective depth or joint scopes changed, including on a backward seek. */
export function changedContactWindows(
  world: IPersistentCollisionWorld,
  allowances: readonly IAutoMovieSceneCollision.IAllowance[],
  depths: ReadonlyMap<string, ReadonlyMap<string, number>>,
  seconds: number,
): string[] {
  const next: Map<string, IContactScope[]> = new Map();
  for (const [first, partners] of depths)
    for (const [second, maxPenetration] of partners)
      next.set(collisionPairKey(first, second), [{ first: undefined, second: undefined, maxPenetration }]);
  for (const entry of allowances) {
    if (entry.firstJoints === undefined && entry.secondJoints === undefined) continue;
    if (seconds < entry.startSeconds || !beforeAllowanceEnd(entry, seconds)) continue;
    const ordered: boolean = entry.first < entry.second;
    const key: string = collisionPairKey(entry.first, entry.second);
    const scope: IContactScope = {
      first: (ordered ? entry.firstJoints : entry.secondJoints)?.slice(),
      second: (ordered ? entry.secondJoints : entry.firstJoints)?.slice(),
      maxPenetration: entry.maxPenetration,
    };
    const known: IContactScope[] | undefined = next.get(key);
    if (known) known.push(scope);
    else next.set(key, [scope]);
  }
  const changed: string[] = [];
  for (const [key, scopes] of next)
    if (!samePlainValue(scopes, world.windows.get(key))) changed.push(key);
  for (const key of world.windows.keys())
    if (!next.has(key)) changed.push(key);
  world.windows = next;
  return changed;
}
